'use client';

import { usePWALoading } from '@/lib/hooks/usePWALoading';
import { PWASplashScreen } from './pwa-splash-screen';

interface PWALoadingWrapperProps {
    children: React.ReactNode;
}

export function PWALoadingWrapper({ children }: PWALoadingWrapperProps) {
    const { isLoading, isPWA, hideSplashScreen } = usePWALoading();

    // In development, always render children without splash screen
    if (process.env.NODE_ENV !== 'production') {
        return <>{children}</>;
    }

    return (
        <>
            {isPWA && (
                <PWASplashScreen
                    isVisible={isLoading}
                    onComplete={hideSplashScreen}
                />
            )}
            {children}
        </>
    );
}
