'use client';

import { Building2 } from 'lucide-react';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

export const ShopsHeader = memo(() => {
    const { t } = useTranslation();

    return (
        <div className="bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="text-center">
                    <div className="flex items-center justify-center mb-6">
                        <div className="p-4 bg-white/20 backdrop-blur-sm rounded-2xl">
                            <Building2 className="w-12 h-12" />
                        </div>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold mb-4">
                        {t('shops.title')}
                    </h1>
                    <p className="text-xl text-orange-100 max-w-2xl mx-auto">
                        {t('shops.subtitle')}
                    </p>
                </div>
            </div>
        </div>
    );
});

ShopsHeader.displayName = 'ShopsHeader';
