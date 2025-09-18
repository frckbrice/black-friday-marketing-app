'use client';

import { ChevronRight, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Product } from '../../../../types';
import ErrorBoundary from '../../../performance/ErrorBoundary';
import { ProductCard } from './ProductCard';

// Featured Products Types
export interface FeaturedProductsProps {
  products: Product[];
  locale: string;
  onLikeProduct?: (productId: string) => Promise<void>;
  onFollowShop?: (shopId: string) => Promise<void>;
  onPlayGame?: (productId: string) => void;
  onBuyNow?: (productId: string) => void;
  onShare?: (productId: string) => Promise<void>;
  likedProducts?: Set<string>;
  followedShops?: Set<string>;
  loading?: boolean;
  className?: string;
}

const FeaturedProducts = React.memo<FeaturedProductsProps>(
  function FeaturedProducts({
    products = [],
    locale,
    onLikeProduct,
    onFollowShop,
    onPlayGame,
    onBuyNow,
    onShare,
    likedProducts = new Set(),
    followedShops = new Set(),
    loading = false,
    className = '',
  }) {
    const { t } = useTranslation();

    // Memoize products to avoid unnecessary re-renders
    const memoizedProducts = useMemo(() => products, [products]);

    if (memoizedProducts.length === 0) {
      return null;
    }

    const ErrorFallback = ({ retry }: { error?: Error; retry: () => void }) => (
      <div className='mb-16 p-8 bg-red-50 dark:bg-red-900/20 rounded-lg text-center'>
        <p className='text-red-600 dark:text-red-400 mb-4'>
          {t('common.errorLoadingProducts') || 'Error loading products'}
        </p>
        <button
          onClick={retry}
          className='px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700'
        >
          Try Again
        </button>
      </div>
    );

    return (
      <ErrorBoundary fallback={ErrorFallback}>
        <div className={`mb-16 ${className}`}>
          {/* Header */}
          <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-8 space-y-4 sm:space-y-0'>
            <div className='flex items-center'>
              <div className='p-2 sm:p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl text-white mr-3 sm:mr-4'>
                <ShoppingBag className='w-5 h-5 sm:w-6 sm:h-6' />
              </div>
              <div>
                <h2 className='text-xl sm:text-3xl font-bold text-gray-900 dark:text-white leading-tight'>
                  {t('marketplace.featuredProducts')}
                </h2>
                <p className='text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1'>
                  {t('marketplace.hotPicksHighParticipation')}
                </p>
              </div>
            </div>

            <Link
              href='/products'
              className='text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300 font-medium text-sm flex items-center self-start sm:self-center'
            >
              {t('marketplace.viewAll')}
              <ChevronRight className='w-4 h-4 ml-1' />
            </Link>
          </div>

          {/* Mobile: Horizontal scroll, Desktop: Grid */}
          <div className='block sm:hidden'>
            <div
              className='flex overflow-x-auto scrollbar-hide space-x-4 pb-4'
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {memoizedProducts.slice(0, 8).map(product => (
                <div key={product.id} className='flex-shrink-0 w-72'>
                  <ProductCard
                    product={product}
                    locale={locale}
                    onLikeProduct={onLikeProduct}
                    onFollowShop={onFollowShop}
                    onPlayGame={onPlayGame}
                    onBuyNow={onBuyNow}
                    onShare={onShare}
                    likedProducts={likedProducts}
                    followedShops={followedShops}
                    showBuyNow={true}
                    className='h-full'
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Desktop Grid */}
          <div className='hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'>
            {memoizedProducts.slice(0, 8).map(product => (
              <ProductCard
                key={product.id}
                product={product}
                locale={locale}
                onLikeProduct={onLikeProduct}
                onFollowShop={onFollowShop}
                onPlayGame={onPlayGame}
                onBuyNow={onBuyNow}
                onShare={onShare}
                likedProducts={likedProducts}
                followedShops={followedShops}
                showBuyNow={true}
                className='h-full'
              />
            ))}
          </div>

          {/* See All Section */}
          {memoizedProducts.length >= 4 && (
            <div className='mt-8 text-center'>
              <Link
                href='/products'
                className='inline-flex items-center px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold rounded-2xl transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl'
              >
                <ShoppingBag className='w-5 h-5 mr-2' />
                {t('marketplace.exploreAllProducts')}
                <ChevronRight className='w-5 h-5 ml-2' />
              </Link>
            </div>
          )}
        </div>
      </ErrorBoundary>
    );
  }
);

export default FeaturedProducts;
