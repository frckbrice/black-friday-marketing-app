'use client';

import { memo } from 'react';
import { useTranslation } from 'react-i18next';

interface ShopsStatsProps {
    showing: number;
    total: number;
}

export const ShopsStats = memo<ShopsStatsProps>(({ showing, total }) => {
    const { t } = useTranslation();

    if (showing === 0) return null;

    return (
        <div className="mt-12 text-center">
            <p className="text-gray-600 dark:text-gray-400">
                {t('shops.showingResults', { count: showing, total: total })}
            </p>
        </div>
    );
});

ShopsStats.displayName = 'ShopsStats';
