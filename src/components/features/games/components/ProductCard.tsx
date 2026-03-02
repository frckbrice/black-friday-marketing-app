'use client';

import { ShopInfoModal } from '@/components/features/shops/components/ShopInfoModal';
import { FollowButton, LikeButton } from '@/components/features/social';
import OptimizedImage from '@/components/performance/OptimizedImage';
// import { EnhancedImageZoom } from '@/components/ui/enhanced-image-zoom';
import { useCart } from '@/contexts/CartContext';
import { formatCurrency } from '@/lib/utils/currency';
import { Play, Plus, Share2, ShoppingCart, Star, Users } from 'lucide-react';
import Link from 'next/link';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Product } from '../../../../types';
import { PaymentModal } from './PaymentModal';

interface ProductCardProps {
  product: Product;
  locale: string;
  onLikeProduct?: (productId: string) => Promise<void>;
  onFollowShop?: (shopId: string) => Promise<void>;
  onPlayGame?: (productId: string) => void;
  onBuyNow?: (productId: string) => void;
  onShare?: (productId: string) => Promise<void>;
  likedProducts?: Set<string>;
  followedShops?: Set<string>;
  showBuyNow?: boolean; // Control whether to show buy now button
  showAddToCart?: boolean; // Control whether to show add to cart button
  handlePaymentInternally?: boolean; // If true, handle payment modal internally, don't call parent handlers
  className?: string;
}

export const ProductCard = React.memo<ProductCardProps>(function ProductCard({
  product,
  locale,
  onLikeProduct,
  onFollowShop,
  onPlayGame,
  onBuyNow,
  onShare,
  likedProducts = new Set(),
  followedShops = new Set(),
  showBuyNow = false, // Default to false for game page
  showAddToCart = false, // Default to false for game page
  handlePaymentInternally = true, // Default to true to avoid parent handler conflicts
  className = '',
}) {
  const { t } = useTranslation();
  const { addItem, getItemQuantity } = useCart();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showShopInfo, setShowShopInfo] = useState(false);

  // Payment modal state
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isLotteryPlay, setIsLotteryPlay] = useState(false);

  const hasDiscount =
    product.originalPrice && product.originalPrice > product.price;
  const discountPercentage = hasDiscount
    ? Math.round(
        ((product.originalPrice! - product.price) / product.originalPrice!) *
          100
      )
    : 0;

  const handleShare = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (onShare) {
        onShare(product.id);
      }
    },
    [onShare, product.id]
  );

  const handlePlay = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (handlePaymentInternally) {
        // Handle lottery play internally
        setIsLotteryPlay(true);
        setShowPaymentModal(true);
      } else {
        // Let parent handle the play flow
        if (onPlayGame) {
          onPlayGame(product.id);
        }
      }
    },
    [onPlayGame, product.id, handlePaymentInternally]
  );

  const handleBuyNow = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (handlePaymentInternally) {
        // Handle payment internally - open our own payment modal
        setIsLotteryPlay(false);
        setShowPaymentModal(true);
      } else {
        // Let parent handle the payment flow
        if (onBuyNow) {
          onBuyNow(product.id);
        }
      }
    },
    [onBuyNow, product.id, handlePaymentInternally]
  );

  const handleAddToCart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (product.status === 'OUT_OF_STOCK') {
        toast.error(t('marketplace.outOfStock'));
        return;
      }

      if (!product.shop) {
        toast.error(t('marketplace.shopInformationUnavailable'));
        return;
      }

      addItem({
        productId: product.id,
        productName: product.name,
        productImage:
          product.images.length > 0
            ? product.images[0]
            : '/placeholder-product.jpg',
        price: product.price,
        quantity: 1,
        size: undefined, // You might want to add size selection
        shopId: product.shop.id || '',
        shopName: product.shop.name || '',
      });
    },
    [addItem, product, t]
  );

  const cartQuantity = getItemQuantity(product.id);

  return (
    <div
      className={`group relative bg-white dark:bg-gray-800 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-200 dark:border-gray-700 hover:transform hover:scale-[1.02] h-[560px] sm:h-[580px] flex flex-col ${className}`}
    >
      {/* Status Badges */}
      <div className='absolute top-2 left-2 z-20 flex flex-col space-y-1'>
        {product.isNew && (
          <div className='bg-green-500 text-white text-[10px] sm:text-xs font-bold px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-full shadow-lg'>
            {t('marketplace.new')}
          </div>
        )}
        {hasDiscount && (
          <div className='bg-red-500 text-white text-[10px] sm:text-xs font-bold px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-full shadow-lg'>
            -{discountPercentage}%
          </div>
        )}
        {product.isFeatured && (
          <div className='bg-yellow-500 text-black text-[10px] sm:text-xs font-bold px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-full shadow-lg'>
            {t('marketplace.featured')}
          </div>
        )}
      </div>

      {/* Enhanced Action Buttons */}
      <div className='absolute top-3 right-3 z-20 flex flex-col space-y-3'>
        <LikeButton
          targetId={product.id}
          targetType='PRODUCT'
          variant='icon'
          showCount={false}
          size='sm'
          className='!w-7 !h-7 sm:!w-10 sm:!h-10 !bg-white/90 !shadow-xl !border !border-gray-200/50 backdrop-blur-md hover:!bg-pink-50 hover:!border-pink-200 hover:!shadow-2xl !rounded-full !transition-all !duration-300 hover:!scale-110 !text-gray-600 hover:!text-pink-500'
        />

        <button
          onClick={handleShare}
          className='group/share w-7 h-7 sm:w-10 sm:h-10 bg-white/90 backdrop-blur-md text-gray-600 hover:bg-blue-50 hover:text-blue-500 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-xl border border-gray-200/50 hover:border-blue-200 hover:shadow-2xl'
          title={t('common.share')}
        >
          <Share2 className='w-3 h-3 sm:w-4 sm:h-4 stroke-2 transition-transform duration-200 group-hover/share:rotate-12' />
        </button>
      </div>

      {/* Enhanced Product Image with Mouse Zooming */}
      <Link href={`/products/${product.id}`} className='block'>
        <div className='relative h-52 sm:h-64 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 overflow-hidden'>
          {!imageLoaded && (
            <div className='absolute inset-0 animate-pulse bg-gray-200 dark:bg-gray-600' />
          )}

          {product.images.length > 0 ? (
            <OptimizedImage
              src={product.images[0] || ''}
              alt={product.name || 'Product Image'}
              // width={300}
              // height={300}
              fill
              className='object-cover h-full w-full p-2 transition-transform duration-300 hover:scale-105'
              sizes='(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'
              priority={product.isFeatured}
              quality={80}
              onLoad={() => setImageLoaded(true)}
            />
          ) : (
            <div className='absolute inset-0 flex items-center justify-center'>
              <div className='text-6xl opacity-50'>📦</div>
            </div>
          )}
        </div>
      </Link>

      {/* Product Content */}
      <div className='p-3 sm:p-4 flex flex-col flex-1'>
        {/* Shop Follow Button */}
        <div className='flex items-center justify-between mb-3'>
          {product.shop && product.shop.id && (
            <>
              <FollowButton
                targetId={product.shop.id}
                targetType='SHOP'
                targetName={product.shop.name || 'Shop'}
                variant='compact'
                showCount={false}
                onFollow={
                  onFollowShop
                    ? async shopId => onFollowShop(shopId)
                    : undefined
                }
              />

              <button
                onClick={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowShopInfo(true);
                }}
                className='w-10 h-10 rounded-full border border-blue-600 text-blue-600 hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-blue-900/20 flex items-center justify-center transition-colors'
                aria-label={t('social.contactShop')}
                title={t('social.contactShop') || ''}
              >
                <svg
                  xmlns='http://www.w3.org/2000/svg'
                  viewBox='0 0 24 24'
                  fill='currentColor'
                  className='w-4 h-4'
                >
                  <path d='M2.25 12.004a8.999 8.999 0 0 1 15.364-6.364 9 9 0 0 1-9.193 14.707l-4.27 1.068a.75.75 0 0 1-.904-.905l1.068-4.27a8.96 8.96 0 0 1-2.065-4.236Z' />
                </svg>
              </button>
            </>
          )}
        </div>

        {/* Product Info */}
        <Link href={`/products/${product.id}`} className='block mb-3'>
          <h3 className='font-semibold text-[13px] sm:text-base text-gray-900 dark:text-white mb-1.5 sm:mb-2 line-clamp-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors leading-snug'>
            {product.name}
          </h3>

          <div className='flex items-center space-x-2 mb-1.5 sm:mb-2'>
            {hasDiscount && (
              <span className='text-[12px] sm:text-sm text-gray-500 dark:text-gray-400 line-through'>
                {formatCurrency(
                  product.originalPrice!,
                  product.currency || 'XAF'
                )}
              </span>
            )}
            <span className='text-base sm:text-lg font-bold text-gray-900 dark:text-white'>
              {formatCurrency(product.price, product.currency || 'XAF')}
            </span>
          </div>
        </Link>

        {/* Lottery Price - Outside Link to be clickable */}
        {product.isLotteryEnabled && product.lotteryPrice && (
          <button
            onClick={handlePlay}
            disabled={product.status === 'OUT_OF_STOCK'}
            className='flex items-center text-sm text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 mb-3 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed'
          >
            <Play className='w-4 h-4 mr-1' />
            <span className='underline'>
              {t('marketplace.playFor')}{' '}
              {formatCurrency(product.lotteryPrice, product.currency || 'XAF')}
            </span>
          </button>
        )}
        {/* Show play button for products without explicit lottery setup but with default lottery pricing */}
        {!product.isLotteryEnabled && product.price > 0 && (
          <button
            onClick={handlePlay}
            disabled={product.status === 'OUT_OF_STOCK'}
            className='flex items-center text-sm text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 mb-3 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed'
          >
            <Play className='w-4 h-4 mr-1' />
            <span className='underline'>
              {t('marketplace.playFor')}{' '}
              {formatCurrency(
                Math.floor(product.price * 0.1),
                product.currency || 'XAF'
              )}
            </span>
          </button>
        )}

        {/* Stats */}
        <div className='grid grid-cols-3 gap-1.5 sm:gap-2 mb-3 sm:mb-4'>
          <div className='text-center'>
            <div className='text-[11px] sm:text-xs text-gray-500 dark:text-gray-400'>
              {t('marketplace.likes')}
            </div>
            <div className='font-semibold text-[12px] sm:text-sm text-gray-900 dark:text-white'>
              {product.likeCount || 0}
            </div>
          </div>
          <div className='text-center'>
            <div className='text-[11px] sm:text-xs text-gray-500 dark:text-gray-400'>
              {t('marketplace.played')}
            </div>
            <div className='font-semibold text-[12px] sm:text-sm text-gray-900 dark:text-white'>
              {product.playedCount || 0}
            </div>
          </div>
          <div className='text-center'>
            <div className='text-[11px] sm:text-xs text-gray-500 dark:text-gray-400'>
              {t('marketplace.rating')}
            </div>
            <div className='font-semibold text-[12px] sm:text-sm text-gray-900 dark:text-white flex items-center justify-center'>
              <Star className='w-2.5 h-2.5 sm:w-3 sm:h-3 text-yellow-500 mr-1 fill-current' />
              {(product.rating || 0).toFixed(1)}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className='space-y-2 mt-auto'>
          {/* {product.isLotteryEnabled && (
            <button
              onClick={handlePlay}
              disabled={product.status === 'OUT_OF_STOCK'}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 disabled:from-gray-400 disabled:to-gray-500 text-white font-semibold py-2 px-4 rounded-xl transition-all duration-200 transform hover:scale-105 disabled:transform-none disabled:cursor-not-allowed flex items-center justify-center"
            >
              <Play className="w-4 h-4 mr-2" />
              {product.status === 'OUT_OF_STOCK' ? t('marketplace.outOfStock') : t('marketplace.playNow')}
            </button>
          )} */}

          {showBuyNow && (
            <button
              onClick={handleBuyNow}
              disabled={product.status === 'OUT_OF_STOCK'}
              className='w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-xl transition-all duration-200 transform hover:scale-105 disabled:transform-none disabled:cursor-not-allowed flex items-center justify-center'
            >
              <ShoppingCart className='w-4 h-4 mr-2' />
              {product.status === 'OUT_OF_STOCK'
                ? t('marketplace.outOfStock')
                : t('marketplace.buyNow')}
            </button>
          )}

          {showAddToCart && (
            <button
              onClick={handleAddToCart}
              disabled={product.status === 'OUT_OF_STOCK'}
              className='w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-xl transition-all duration-200 transform hover:scale-105 disabled:transform-none disabled:cursor-not-allowed flex items-center justify-center relative'
            >
              <Plus className='w-4 h-4 mr-2' />
              {product.status === 'OUT_OF_STOCK'
                ? t('marketplace.outOfStock')
                : t('marketplace.addToCart')}
              {cartQuantity > 0 && (
                <span className='absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold'>
                  {cartQuantity}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Stock Indicator */}
        {product.stockQuantity &&
          product.stockQuantity > 0 &&
          product.stockQuantity <= 5 && (
            <div className='mt-2 text-xs text-red-600 dark:text-red-400 text-center'>
              {t('marketplace.lowStock', { count: product.stockQuantity })}
            </div>
          )}

        {/* Social Proof */}
        {product.playedCount > 0 && (
          <div className='mt-2 text-xs text-gray-500 dark:text-gray-400 text-center flex items-center justify-center'>
            <Users className='w-3 h-3 mr-1' />
            {t('marketplace.playedToday', { count: product.playedCount })}
          </div>
        )}
      </div>

      {/* Hover Effect Overlay */}
      <div className='absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl' />

      {/* Payment Modal - Only render when handling payment internally */}
      {handlePaymentInternally && (
        <PaymentModal
          product={product}
          isLotteryPlay={isLotteryPlay}
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false);
            setIsLotteryPlay(false);
          }}
        />
      )}

      {/* Shop Info Modal triggered from chat icon */}
      {showShopInfo && product.shop && (
        <ShopInfoModal
          isOpen={showShopInfo}
          onClose={() => setShowShopInfo(false)}
          shop={
            {
              id: product.shop.id,
              name: product.shop.name || '',
              description: product.shop.description || '',
              logoUrl: product.shop.logoUrl,
              bannerUrl: product.shop.bannerUrl,
              categories: [],
              status: 'active',
              rating: product.shop.rating || 0,
              reviewsCount: (product as any).reviewsCount || 0,
              followersCount: (product as any).followersCount || 0,
              productsCount: (product as any).productsCount || 0,
              contactInfo: {
                email: (product.shop as any).contactEmail || '',
                phone: (product.shop as any).contactPhone || '',
                website: (product.shop as any).website || '',
              },
            } as any
          }
        />
      )}
    </div>
  );
});
