'use client';

import { Heart, Sparkles } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Product } from '../../../../types';
import { ProductCard } from './ProductCard';

interface PersonalizedRecommendationsProps {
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

const PersonalizedRecommendations =
  React.memo<PersonalizedRecommendationsProps>(
    function PersonalizedRecommendations({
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

      if (products.length === 0) {
        return null;
      }

      return (
        <div className={`mb-16 ${className}`}>
          {/* Header */}
          <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-8 space-y-4 sm:space-y-0'>
            <div className='flex items-center'>
              <div className='p-2 sm:p-3 bg-gradient-to-br from-pink-500 to-purple-600 rounded-xl text-white mr-3 sm:mr-4'>
                <Sparkles className='w-5 h-5 sm:w-6 sm:h-6' />
              </div>
              <div>
                <h2 className='text-xl sm:text-3xl font-bold text-gray-900 dark:text-white leading-tight'>
                  {t('marketplace.personalized.productsYouMightLike')}
                </h2>
                <p className='text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1'>
                  {t('marketplace.personalized.personalizedRecommendations')}
                </p>
              </div>
            </div>

            <div className='flex items-center text-pink-600 dark:text-pink-400 self-start sm:self-center'>
              <Heart className='w-4 h-4 mr-2' />
              <span className='text-sm font-medium'>
                {t('marketplace.personalized.basedOnYourLikes')}
              </span>
            </div>
          </div>

          {/* Mobile: Horizontal scroll, Desktop: Grid */}
          <div className='block sm:hidden'>
            <div
              className='flex overflow-x-auto scrollbar-hide space-x-4 pb-4'
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {products.slice(0, 8).map(product => (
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
                    showBuyNow={false}
                    className='h-full'
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Desktop Grid */}
          <div className='hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'>
            {products.slice(0, 8).map(product => (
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
                showBuyNow={false}
                className='h-full'
              />
            ))}
          </div>

          {/* Personalization Note */}
          <div className='mt-8 text-center'>
            <p className='text-sm text-gray-500 dark:text-gray-400 max-w-2xl mx-auto'>
              {t('marketplace.personalized.personalizationNote')}
            </p>
          </div>
        </div>
      );
    }
  );

export default PersonalizedRecommendations;
