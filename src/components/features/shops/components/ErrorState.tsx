'use client';

import { Button } from '@/components/ui/Button';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

interface ErrorStateProps {
    onRetry?: () => void;
}

export const ErrorState = memo<ErrorStateProps>(({ onRetry }) => {
    const { t } = useTranslation();

    const handleRetry = () => {
        if (onRetry) {
            onRetry();
        } else {
            window.location.reload();
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
            <div className="text-center">
                <div className="text-6xl mb-4">😞</div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    {t('shops.error.title')}
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                    {t('shops.error.description')}
                </p>
                <Button onClick={handleRetry}>
                    {t('common.tryAgain')}
                </Button>
            </div>
        </div>
    );
});

ErrorState.displayName = 'ErrorState';
