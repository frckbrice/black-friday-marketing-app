'use client';

import { Button } from '@/components/ui/Button';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

interface EmptyStateProps {
    onClearFilters?: () => void;
    showClearButton?: boolean;
}

export const EmptyState = memo<EmptyStateProps>(({
    onClearFilters,
    showClearButton = true
}) => {
    const { t } = useTranslation();

    return (
        <div className="text-center py-16">
            <div className="text-6xl mb-4">🏪</div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                {t('shops.noShops.title')}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
                {t('shops.noShops.description')}
            </p>
            {showClearButton && onClearFilters && (
                <Button onClick={onClearFilters}>
                    {t('shops.clearFilters')}
                </Button>
            )}
        </div>
    );
});

EmptyState.displayName = 'EmptyState';
