'use client';

import { ChatButton, FollowButton } from '@/components/features/social';
import { Shop } from '@/types';
import { Star, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import React from 'react';
import { useTranslation } from 'react-i18next';

interface TopShopsProps {
  shops: Shop[];
  loading?: boolean;
  className?: string;
}

const TopShops = React.memo<TopShopsProps>(function TopShops({
  shops = [],
  loading = false,
  className = '',
}) {
  const { t } = useTranslation();

  if (shops.length === 0) {
    return null;
  }

  return (
    <div className={`mb-8 sm:mb-12 ${className}`}>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-8 space-y-4 sm:space-y-0'>
        <div className='flex items-center'>
          <div className='p-2 sm:p-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl text-white mr-3 sm:mr-4'>
            <Users className='w-5 h-5 sm:w-6 sm:h-6' />
          </div>
          <div>
            <h2 className='text-xl sm:text-3xl font-bold text-gray-900 dark:text-white leading-tight'>
              {t('marketplace.topShops.title')}
            </h2>
            <p className='text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1'>
              {t('marketplace.topShops.subtitle')}
            </p>
          </div>
        </div>

        <Link
          href='/shops'
          className='text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 font-medium text-sm flex items-center self-start sm:self-center'
        >
          {t('marketplace.topShops.viewAll')}
        </Link>
      </div>

      {/* Mobile: Horizontal scroll, Desktop: Grid */}
      <div className='block sm:hidden'>
        <div
          className='flex overflow-x-auto scrollbar-hide space-x-4 pb-4'
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {shops.slice(0, 8).map(shop => (
            <div key={shop.id} className='flex-shrink-0 w-64'>
              <div className='group relative bg-white dark:bg-gray-800 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-200 dark:border-gray-700 hover:transform hover:scale-[1.02] h-full'>
                {/* Shop Banner */}
                <div className='relative h-20 bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/20 dark:to-pink-900/20'>
                  {/* Use shop banners if available, otherwise fall back to bannerUrl */}
                  {shop.banners && shop.banners.length > 0 ? (
                    <Image
                      src={shop.banners[0].imageUrl}
                      alt={`${shop.name} banner`}
                      fill
                      className='object-cover'
                      sizes='256px'
                    />
                  ) : shop.bannerUrl ? (
                    <Image
                      src={shop.bannerUrl}
                      alt={`${shop.name} banner`}
                      fill
                      className='object-cover'
                      sizes='256px'
                    />
                  ) : (
                    <div className='absolute inset-0 bg-gradient-to-br from-purple-500/20 to-pink-500/20' />
                  )}

                  {/* Verified Badge */}
                  {shop.isVerified && (
                    <div className='absolute top-2 right-2'>
                      <div className='bg-blue-500 text-white rounded-full p-1'>
                        <Star className='w-3 h-3 fill-current' />
                      </div>
                    </div>
                  )}
                </div>

                {/* Shop Logo */}
                <div className='absolute top-12 left-3 w-12 h-12 border-3 border-white dark:border-gray-800 rounded-lg overflow-hidden bg-white dark:bg-gray-800 shadow-lg'>
                  {shop.logoUrl ? (
                    <Image
                      src={shop.logoUrl}
                      alt={`${shop.name} logo`}
                      fill
                      className='object-cover'
                      sizes='48px'
                      onError={e => {
                        // Hide the image and show fallback
                        e.currentTarget.style.display = 'none';
                        const fallback =
                          e.currentTarget.parentElement?.querySelector(
                            '.logo-fallback'
                          );
                        if (fallback) {
                          (fallback as HTMLElement).style.display = 'flex';
                        }
                      }}
                    />
                  ) : null}
                  <div
                    className='logo-fallback w-full h-full flex items-center justify-center text-lg bg-gradient-to-br from-purple-500 to-pink-500 text-white'
                    style={{ display: shop.logoUrl ? 'none' : 'flex' }}
                  >
                    {shop.name.charAt(0).toUpperCase()}
                  </div>
                </div>

                {/* Shop Content */}
                <div className='p-3 pt-6'>
                  <div className='flex items-start justify-between mb-3'>
                    <div className='flex-1 min-w-0'>
                      <h3 className='text-base font-bold text-gray-900 dark:text-white truncate leading-tight'>
                        {shop.name}
                      </h3>
                      <p className='text-xs text-gray-600 dark:text-gray-400 line-clamp-2 mt-1 leading-relaxed'>
                        {shop.description}
                      </p>
                    </div>
                  </div>

                  {/* Shop Stats */}
                  <div className='grid grid-cols-2 gap-2 mb-3'>
                    <div className='text-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg'>
                      <div className='text-xs font-semibold text-gray-900 dark:text-white'>
                        {shop.productsCount || 0}
                      </div>
                      <div className='text-xs text-gray-500 dark:text-gray-400'>
                        {t('marketplace.topShops.products')}
                      </div>
                    </div>

                    <div className='text-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg'>
                      <div className='text-xs font-semibold text-gray-900 dark:text-white flex items-center justify-center'>
                        <Star className='w-3 h-3 text-yellow-500 mr-1 fill-current' />
                        {(shop.rating || 0).toFixed(1)}
                      </div>
                      <div className='text-xs text-gray-500 dark:text-gray-400'>
                        ({shop.reviewsCount})
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className='space-y-2'>
                    <div className='flex space-x-2'>
                      <div className='flex-1'>
                        <FollowButton
                          targetId={shop.id}
                          targetType='SHOP'
                          targetName={shop.name}
                          variant='compact'
                          showCount={false}
                          className='w-full text-xs'
                        />
                      </div>

                      <ChatButton
                        targetId={shop.id}
                        targetType='SHOP'
                        targetName={shop.name}
                        variant='icon'
                        className='px-2 py-2'
                      />
                    </div>

                    <Link
                      href={`/shops/${shop.id}`}
                      className='block w-full text-center py-2 text-xs font-medium text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 transition-colors rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/20'
                    >
                      {t('marketplace.topShops.viewShop')}
                    </Link>
                  </div>
                </div>

                {/* Hover overlay */}
                <div className='absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none' />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop Grid */}
      <div className='hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6'>
        {shops.slice(0, 8).map(shop => (
          <div
            key={shop.id}
            className='group relative bg-white dark:bg-gray-800 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-200 dark:border-gray-700 hover:transform hover:scale-[1.02] h-full'
          >
            {/* Shop Banner */}
            <div className='relative h-20 sm:h-24 bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/20 dark:to-pink-900/20'>
              {shop.bannerUrl ? (
                <Image
                  src={shop.bannerUrl}
                  alt={`${shop.name} banner`}
                  fill
                  className='object-cover'
                  sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw'
                />
              ) : (
                <div className='absolute inset-0 bg-gradient-to-br from-purple-500/20 to-pink-500/20' />
              )}

              {/* Verified Badge */}
              {shop.isVerified && (
                <div className='absolute top-2 right-2'>
                  <div className='bg-blue-500 text-white rounded-full p-1'>
                    <Star className='w-3 h-3 fill-current' />
                  </div>
                </div>
              )}
            </div>

            {/* Shop Logo */}
            <div className='absolute top-12 sm:top-16 left-3 sm:left-4 w-12 h-12 sm:w-16 sm:h-16 border-3 sm:border-4 border-white dark:border-gray-800 rounded-lg sm:rounded-xl overflow-hidden bg-white dark:bg-gray-800 shadow-lg'>
              {shop.logoUrl ? (
                <Image
                  src={shop.logoUrl}
                  alt={`${shop.name} logo`}
                  fill
                  className='object-cover'
                  sizes='(max-width: 640px) 48px, 64px'
                  onError={e => {
                    // Hide the image and show fallback
                    e.currentTarget.style.display = 'none';
                    const fallback =
                      e.currentTarget.parentElement?.querySelector(
                        '.logo-fallback'
                      );
                    if (fallback) {
                      (fallback as HTMLElement).style.display = 'flex';
                    }
                  }}
                />
              ) : null}
              <div
                className='logo-fallback w-full h-full flex items-center justify-center text-lg sm:text-2xl bg-gradient-to-br from-purple-500 to-pink-500 text-white'
                style={{ display: shop.logoUrl ? 'none' : 'flex' }}
              >
                {shop.name.charAt(0).toUpperCase()}
              </div>
            </div>

            {/* Shop Content */}
            <div className='p-3 sm:p-4 pt-6 sm:pt-8'>
              <div className='flex items-start justify-between mb-3'>
                <div className='flex-1 min-w-0'>
                  <h3 className='text-base sm:text-lg font-bold text-gray-900 dark:text-white truncate leading-tight'>
                    {shop.name}
                  </h3>
                  <p className='text-xs sm:text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mt-1 leading-relaxed'>
                    {shop.description}
                  </p>
                </div>
              </div>

              {/* Shop Stats */}
              <div className='grid grid-cols-2 gap-2 sm:gap-3 mb-3 sm:mb-4'>
                <div className='text-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg'>
                  <div className='text-xs sm:text-sm font-semibold text-gray-900 dark:text-white'>
                    {shop.productsCount || 0}
                  </div>
                  <div className='text-xs text-gray-500 dark:text-gray-400'>
                    {t('marketplace.topShops.products')}
                  </div>
                </div>

                <div className='text-center p-2 bg-gray-50 dark:bg-gray-700 rounded-lg'>
                  <div className='text-xs sm:text-sm font-semibold text-gray-900 dark:text-white flex items-center justify-center'>
                    <Star className='w-3 h-3 text-yellow-500 mr-1 fill-current' />
                    {(shop.rating || 0).toFixed(1)}
                  </div>
                  <div className='text-xs text-gray-500 dark:text-gray-400'>
                    ({shop.reviewsCount})
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className='space-y-2'>
                <div className='flex space-x-2'>
                  <div className='flex-1'>
                    <FollowButton
                      targetId={shop.id}
                      targetType='SHOP'
                      targetName={shop.name}
                      variant='compact'
                      showCount={false}
                      className='w-full text-xs sm:text-sm'
                    />
                  </div>

                  <ChatButton
                    targetId={shop.id}
                    targetType='SHOP'
                    targetName={shop.name}
                    variant='icon'
                    className='px-2 sm:px-3 py-2'
                  />
                </div>

                <Link
                  href={`/shops/${shop.id}`}
                  className='block w-full text-center py-2 text-xs sm:text-sm font-medium text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 transition-colors rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/20'
                >
                  {t('marketplace.topShops.viewShop')}
                </Link>
              </div>
            </div>

            {/* Hover overlay */}
            <div className='absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none' />
          </div>
        ))}
      </div>

      {/* View All Section */}
      {shops.length >= 4 && (
        <div className='mt-6 sm:mt-8 text-center'>
          <Link
            href='/shops'
            className='inline-flex items-center px-5 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white font-semibold rounded-xl sm:rounded-2xl transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl text-sm sm:text-base'
          >
            <Users className='w-4 h-4 sm:w-5 sm:h-5 mr-2' />
            {t('marketplace.topShops.viewAll')}
          </Link>
        </div>
      )}
    </div>
  );
});

export default TopShops;
