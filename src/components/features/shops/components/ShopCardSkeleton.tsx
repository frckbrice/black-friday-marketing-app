'use client';

import { memo } from 'react';

interface ShopCardSkeletonProps {
    count?: number;
    viewMode?: 'grid' | 'list';
}

const SingleShopCardSkeleton = memo(() => (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 animate-pulse">
        {/* Banner skeleton */}
        <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded-xl mb-4" />

        {/* Logo skeleton */}
        <div className="absolute bottom-4 left-4 w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-xl" />

        {/* Content skeleton */}
        <div className="space-y-3">
            {/* Title skeleton */}
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />

            {/* Category skeleton */}
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />

            {/* Description skeleton */}
            <div className="space-y-2">
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
            </div>

            {/* Stats skeleton */}
            <div className="grid grid-cols-3 gap-4 my-4">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded" />
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded" />
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded" />
            </div>

            {/* Contact info skeleton */}
            <div className="space-y-2">
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
            </div>

            {/* Button skeleton */}
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded" />
        </div>
    </div>
));

SingleShopCardSkeleton.displayName = 'SingleShopCardSkeleton';

export const ShopCardSkeleton = memo<ShopCardSkeletonProps>(({
    count = 6,
    viewMode = 'grid'
}) => {
    const skeletons = Array.from({ length: count }, (_, i) => (
        <SingleShopCardSkeleton key={i} />
    ));

    return (
        <div className={`grid gap-6 ${viewMode === 'grid'
            ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            : 'grid-cols-1'
            }`}>
            {skeletons}
        </div>
    );
});

ShopCardSkeleton.displayName = 'ShopCardSkeleton';
