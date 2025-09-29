'use client';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFCM } from '@/hooks/useFCM';
import { useAuth } from '@/lib/contexts/AuthContext';
import { firebaseConfig, getMessagingInstance } from '@/lib/firebase/config';
import { AlertTriangle, Bug, CheckCircle, RefreshCw, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface DiagnosticsResults {
    firebaseConfig?: {
        apiKey: string;
        authDomain: string;
        projectId: string;
        storageBucket: string;
        messagingSenderId: string;
        appId: string;
        databaseURL: string;
    };
    vapidKey?: string;
    browserSupport?: {
        notifications: string;
        serviceWorker: string;
        pushManager: string;
    };
    fcmStatus?: {
        initialized: string;
        token: string;
        error: string;
    };
    userStatus?: {
        loggedIn: string;
        userId: string;
    };
    messagingInstance?: string;
    serviceWorker?: string;
    notificationPermission?: {
        permission: string;
        granted: string;
    };
}

export function NotificationDiagnostics() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const { fcmToken, isInitialized, error } = useFCM();
    const [diagnostics, setDiagnostics] = useState<DiagnosticsResults>({});
    const [isRunning, setIsRunning] = useState(false);

    const runDiagnostics = async () => {
        setIsRunning(true);
        const results: DiagnosticsResults = {};

        try {
            // Check Firebase Config
            results.firebaseConfig = {
                apiKey: firebaseConfig.apiKey !== 'demo-api-key' ? '✅ Set' : '❌ Using demo key',
                authDomain: firebaseConfig.authDomain !== 'demo-project.firebaseapp.com' ? '✅ Set' : '❌ Using demo domain',
                projectId: firebaseConfig.projectId !== 'demo-project' ? '✅ Set' : '❌ Using demo project',
                storageBucket: firebaseConfig.storageBucket !== 'demo-project.appspot.com' ? '✅ Set' : '❌ Using demo bucket',
                messagingSenderId: firebaseConfig.messagingSenderId !== '123456789' ? '✅ Set' : '❌ Using demo sender ID',
                appId: firebaseConfig.appId !== 'demo-app-id' ? '✅ Set' : '❌ Using demo app ID',
                databaseURL: firebaseConfig.databaseURL ? '✅ Set' : '❌ Missing',
            };

            // Check VAPID Key
            results.vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ? '✅ Set' : '❌ Missing';

            // Check Browser Support
            results.browserSupport = {
                notifications: 'Notification' in window ? '✅ Supported' : '❌ Not supported',
                serviceWorker: 'serviceWorker' in navigator ? '✅ Supported' : '❌ Not supported',
                pushManager: 'PushManager' in window ? '✅ Supported' : '❌ Not supported',
            };

            // Check FCM Status
            results.fcmStatus = {
                initialized: isInitialized ? '✅ Initialized' : '❌ Not initialized',
                token: fcmToken ? '✅ Token available' : '❌ No token',
                error: error ? `❌ Error: ${error}` : '✅ No errors',
            };

            // Check User Status
            results.userStatus = {
                loggedIn: user?.id ? '✅ Logged in' : '❌ Not logged in',
                userId: user?.id || '❌ No user ID',
            };

            // Test Messaging Instance
            try {
                const messagingInstance = await getMessagingInstance();
                results.messagingInstance = messagingInstance ? '✅ Available' : '❌ Not available';
            } catch (error) {
                results.messagingInstance = `❌ Error: ${error}`;
            }

            // Check Service Worker
            if ('serviceWorker' in navigator) {
                try {
                    const registration = await navigator.serviceWorker.getRegistration('/firebase-messaging-sw.js');
                    results.serviceWorker = registration ? '✅ Registered' : '❌ Not registered';
                } catch (error) {
                    results.serviceWorker = `❌ Error: ${error}`;
                }
            } else {
                results.serviceWorker = '❌ Not supported';
            }

            // Check Notification Permission
            results.notificationPermission = {
                permission: Notification.permission,
                granted: Notification.permission === 'granted' ? '✅ Granted' : '❌ Not granted',
            };

            setDiagnostics(results);
            toast.success('Diagnostics completed!');
        } catch (error) {
            console.error('Diagnostics error:', error);
            toast.error('Failed to run diagnostics');
        } finally {
            setIsRunning(false);
        }
    };

    useEffect(() => {
        runDiagnostics();
    }, [isInitialized, fcmToken, user]);

    const getStatusIcon = (status: string) => {
        if (status.includes('✅')) return <CheckCircle className="h-4 w-4 text-green-500" />;
        if (status.includes('❌')) return <XCircle className="h-4 w-4 text-red-500" />;
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    };

    const getStatusColor = (status: string) => {
        if (status.includes('✅')) return 'text-green-700';
        if (status.includes('❌')) return 'text-red-700';
        return 'text-yellow-700';
    };

    return (
        <Card className="w-full max-w-4xl mx-auto">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Bug className="h-5 w-5" />
                    Notification System Diagnostics
                </CardTitle>
                <CardDescription>
                    Comprehensive check of your notification system setup
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex justify-between items-center">
                    <Button
                        onClick={runDiagnostics}
                        disabled={isRunning}
                        className="flex items-center gap-2"
                    >
                        <RefreshCw className={`h-4 w-4 ${isRunning ? 'animate-spin' : ''}`} />
                        {isRunning ? 'Running Diagnostics...' : 'Run Diagnostics'}
                    </Button>
                </div>

                {Object.keys(diagnostics).length > 0 && (
                    <div className="space-y-4">
                        {/* Firebase Configuration */}
                        <div>
                            <h3 className="font-semibold mb-2">Firebase Configuration</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                                {Object.entries(diagnostics.firebaseConfig || {}).map(([key, value]) => (
                                    <div key={key} className="flex items-center gap-2">
                                        {getStatusIcon(value as string)}
                                        <span className="font-mono text-xs">{key}:</span>
                                        <span className={`text-xs ${getStatusColor(value as string)}`}>
                                            {String(value)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* VAPID Key */}
                        <div>
                            <h3 className="font-semibold mb-2">VAPID Key</h3>
                            <div className="flex items-center gap-2 text-sm">
                                {getStatusIcon(diagnostics.vapidKey as string)}
                                <span className={getStatusColor(diagnostics.vapidKey as string)}>
                                    {diagnostics.vapidKey}
                                </span>
                            </div>
                        </div>

                        {/* Browser Support */}
                        <div>
                            <h3 className="font-semibold mb-2">Browser Support</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                                {Object.entries(diagnostics.browserSupport || {}).map(([key, value]) => (
                                    <div key={key} className="flex items-center gap-2">
                                        {getStatusIcon(value as string)}
                                        <span className="font-mono text-xs">{key}:</span>
                                        <span className={`text-xs ${getStatusColor(value as string)}`}>
                                            {String(value)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* FCM Status */}
                        <div>
                            <h3 className="font-semibold mb-2">FCM Status</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                                {Object.entries(diagnostics.fcmStatus || {}).map(([key, value]) => (
                                    <div key={key} className="flex items-center gap-2">
                                        {getStatusIcon(value as string)}
                                        <span className="font-mono text-xs">{key}:</span>
                                        <span className={`text-xs ${getStatusColor(value as string)}`}>
                                            {String(value)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* User Status */}
                        <div>
                            <h3 className="font-semibold mb-2">User Status</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                                {Object.entries(diagnostics.userStatus || {}).map(([key, value]) => (
                                    <div key={key} className="flex items-center gap-2">
                                        {getStatusIcon(value as string)}
                                        <span className="font-mono text-xs">{key}:</span>
                                        <span className={`text-xs ${getStatusColor(value as string)}`}>
                                            {String(value)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Service Worker */}
                        <div>
                            <h3 className="font-semibold mb-2">Service Worker</h3>
                            <div className="flex items-center gap-2 text-sm">
                                {getStatusIcon(diagnostics.serviceWorker as string)}
                                <span className={getStatusColor(diagnostics.serviceWorker as string)}>
                                    {diagnostics.serviceWorker}
                                </span>
                            </div>
                        </div>

                        {/* Messaging Instance */}
                        <div>
                            <h3 className="font-semibold mb-2">Messaging Instance</h3>
                            <div className="flex items-center gap-2 text-sm">
                                {getStatusIcon(diagnostics.messagingInstance as string)}
                                <span className={getStatusColor(diagnostics.messagingInstance as string)}>
                                    {diagnostics.messagingInstance}
                                </span>
                            </div>
                        </div>

                        {/* Notification Permission */}
                        <div>
                            <h3 className="font-semibold mb-2">Notification Permission</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                                {Object.entries(diagnostics.notificationPermission || {}).map(([key, value]) => (
                                    <div key={key} className="flex items-center gap-2">
                                        {getStatusIcon(value as string)}
                                        <span className="font-mono text-xs">{key}:</span>
                                        <span className={`text-xs ${getStatusColor(value as string)}`}>
                                            {String(value)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                <div className="text-xs text-gray-500 mt-4">
                    <p><strong>Note:</strong> This diagnostic tool checks all aspects of your notification system setup.</p>
                    <p>If you see ❌ for any Firebase configuration items, make sure your environment variables are properly set.</p>
                </div>
            </CardContent>
        </Card>
    );
}
