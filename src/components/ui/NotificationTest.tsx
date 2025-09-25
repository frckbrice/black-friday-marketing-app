'use client';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFCM } from '@/hooks/useFCM';
import { useAuth } from '@/lib/contexts/AuthContext';
import { notificationServiceClient } from '@/lib/services/notificationServiceClient';
import { Bell, Send, TestTube } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export function NotificationTest() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const { fcmToken, isInitialized } = useFCM();
    const [isTesting, setIsTesting] = useState(false);

    const testNotification = async () => {
        if (!user?.id) {
            toast.error('Please log in to test notifications');
            return;
        }

        setIsTesting(true);
        try {
            // Test browser notification
            await notificationServiceClient.sendPushNotification({
                userId: user.id,
                title: '🎉 Test Notification!',
                message: 'This is a test notification from BlackFriday. If you can see this, notifications are working!',
                type: 'success',
                timestamp: Date.now(),
                data: { type: 'test', source: 'notification-test' }
            });

            toast.success('Test notification sent! Check your browser notifications.');
        } catch (error) {
            console.error('Test notification error:', error);
            toast.error('Failed to send test notification');
        } finally {
            setIsTesting(false);
        }
    };

    const testFCMNotification = async () => {
        if (!user?.id || !fcmToken) {
            toast.error('FCM token not available. Please enable notifications first.');
            return;
        }

        setIsTesting(true);
        try {
            // Test FCM notification via API
            const response = await fetch('/api/notifications/send-fcm', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    token: fcmToken,
                    notification: {
                        title: '🚀 FCM Test Notification!',
                        message: 'This is a Firebase Cloud Messaging test. If you see this, FCM is working perfectly!',
                        data: { type: 'fcm-test', source: 'notification-test' }
                    }
                })
            });

            if (response.ok) {
                toast.success('FCM test notification sent! Check your notifications.');
            } else {
                const error = await response.json();
                toast.error(`FCM test failed: ${error.error}`);
            }
        } catch (error) {
            console.error('FCM test error:', error);
            toast.error('Failed to send FCM test notification');
        } finally {
            setIsTesting(false);
        }
    };

    if (!isInitialized) {
        return (
            <Card className="w-full max-w-md mx-auto">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <TestTube className="h-5 w-5" />
                        Notification Test
                    </CardTitle>
                    <CardDescription>Initializing notification system...</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="w-full max-w-md mx-auto">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <TestTube className="h-5 w-5" />
                    Notification Test
                </CardTitle>
                <CardDescription>
                    Test your notification setup to ensure everything is working
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="text-sm space-y-2">
                    <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4" />
                        <span>FCM Token: {fcmToken ? '✅ Available' : '❌ Not available'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span>User: {user?.id ? '✅ Logged in' : '❌ Not logged in'}</span>
                    </div>
                </div>

                <div className="space-y-2">
                    <Button
                        onClick={testNotification}
                        disabled={isTesting || !user?.id}
                        className="w-full"
                        variant="outline"
                    >
                        <Send className="h-4 w-4 mr-2" />
                        Test Browser Notification
                    </Button>

                    <Button
                        onClick={testFCMNotification}
                        disabled={isTesting || !user?.id || !fcmToken}
                        className="w-full"
                    >
                        <Bell className="h-4 w-4 mr-2" />
                        Test FCM Notification
                    </Button>
                </div>

                <div className="text-xs text-gray-500 text-center">
                    {isTesting && 'Sending test notification...'}
                </div>
            </CardContent>
        </Card>
    );
}
