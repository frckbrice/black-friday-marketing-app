'use client';

import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import { logger } from '@/lib/utils/logger';
import {
  Eye,
  Globe,
  Heart,
  Mail,
  MessageCircle,
  Phone,
  Share2,
  Star,
  Users,
} from 'lucide-react';
import { memo, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import OptimizedImage from '../../../performance/OptimizedImage';
import { ShopInfoModal } from './ShopInfoModal';

interface ShopCardShop {
  id: string;
  name: string;
  description: string;
  logoUrl?: string;
  bannerUrl?: string;
  banners?: Array<{
    id: string;
    imageUrl: string;
    title: string;
    subtitle: string;
    ctaText: string;
    ctaLink: string;
    isActive: boolean;
    order: number;
  }>;
  categories: string[];
  rating: number;
  reviewsCount: number;
  followersCount: number;
  productsCount?: number;
  isVerified?: boolean;
  status: 'active' | 'inactive' | 'suspended' | 'banned';
  contactInfo?: {
    email: string;
    phone: string;
    website: string;
  };
  socialMedia?: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    linkedin?: string;
  };
}

interface ShopCardProps {
  shop: ShopCardShop;
  isFollowed: boolean;
  onFollow: (shopId: string) => void;
  onShare: (shop: ShopCardShop) => void;
  onView: (shopId: string) => void;
  // onChat?: (shopId: string) => void; // Commented out - functionality will be added later
}

// Memoized contact info item to prevent unnecessary re-renders
const ContactInfoItem = memo(
  ({
    icon: Icon,
    text,
    className = '',
  }: {
    icon: React.ComponentType<{ className?: string }>;
    text: string;
    className?: string;
  }) => (
    <div
      className={`flex items-center text-sm text-gray-600 dark:text-gray-400 ${className}`}
    >
      <Icon className='w-4 h-4 mr-2 text-orange-500 flex-shrink-0' />
      <span className='truncate'>{text}</span>
    </div>
  )
);

ContactInfoItem.displayName = 'ContactInfoItem';

// Memoized stats item
const StatsItem = memo(
  ({
    value,
    label,
    icon: Icon,
  }: {
    value: string | number;
    label: string;
    icon?: React.ComponentType<{ className?: string }>;
  }) => (
    <div className='text-center'>
      <div className='text-lg font-bold text-gray-900 dark:text-white flex items-center justify-center'>
        {Icon && <Icon className='w-4 h-4 mr-1' />}
        {value}
      </div>
      <div className='text-xs text-gray-500 dark:text-gray-400'>{label}</div>
    </div>
  )
);

StatsItem.displayName = 'StatsItem';

// Memoized action button
const ActionButton = memo(
  ({
    onClick,
    children,
    variant = 'default',
    size = 'default',
    className = '',
    disabled = false,
  }: {
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
    children: React.ReactNode;
    variant?: 'default' | 'outline';
    size?: 'default' | 'sm';
    className?: string;
    disabled?: boolean;
  }) => (
    <Button
      onClick={onClick}
      variant={variant}
      size={size}
      className={className}
      disabled={disabled}
    >
      {children}
    </Button>
  )
);

ActionButton.displayName = 'ActionButton';

export const ShopCard = memo<ShopCardProps>(
  ({
    shop,
    isFollowed,
    onFollow,
    onShare,
    onView,
    // onChat // Commented out - functionality will be added later
  }) => {
    const { t } = useTranslation();
    const [showInfo, setShowInfo] = useState(false);

    // Debug logging
    // logger.log('ShopCard received shop data:', {
    //   id: shop.id,
    //   name: shop.name,
    //   bannerUrl: shop.bannerUrl,
    //   logoUrl: shop.logoUrl
    // });
    // Test if the fallback image exists
    // logger.log('Testing fallback image path:', '/en/images/lemougoubannerimage.jpeg');
    // Memoized handlers to prevent unnecessary re-renders
    const handleFollow = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onFollow(shop.id);
      },
      [onFollow, shop.id]
    );

    const handleShare = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onShare(shop);
      },
      [onShare, shop]
    );

    const handleView = useCallback(() => {
      onView(shop.id);
    }, [onView, shop.id]);

    // handleChat function commented out - functionality will be added later
    // const handleChat = useCallback((e: React.MouseEvent) => {
    //     e.stopPropagation();
    //     onChat?.(shop.id);
    // }, [onChat, shop.id]);

    // Memoized contact info items
    const contactItems = useMemo(() => {
      const items = [];

      if (shop.contactInfo?.email) {
        items.push(
          <ContactInfoItem
            key='email'
            icon={Mail}
            text={shop.contactInfo.email}
          />
        );
      }

      if (shop.contactInfo?.phone) {
        items.push(
          <ContactInfoItem
            key='phone'
            icon={Phone}
            text={shop.contactInfo.phone}
          />
        );
      }

      if (shop.contactInfo?.website) {
        items.push(
          <ContactInfoItem
            key='website'
            icon={Globe}
            text={shop.contactInfo.website}
          />
        );
      }

      return items;
    }, [shop.contactInfo]);

    return (
      <div
        className={`group relative bg-white dark:bg-gray-800 rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 border-gray-200 dark:border-gray-700 hover:border-orange-400 dark:hover:border-orange-500 cursor-pointer transform hover:-translate-y-1`}
        onClick={handleView}
        role='button'
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && handleView()}
      >
        {/* Banner Image */}
        <div className='relative h-40 overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600'>
          <OptimizedImage
            src={
              shop.banners && shop.banners.length > 0
                ? shop.banners[0].imageUrl
                : shop.bannerUrl || '/en/images/bf.png'
            }
            alt={shop.name}
            fill
            className='object-cover h-full w-full group-hover:scale-105 transition-transform duration-300'
            sizes='(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'
            priority={true}
            onLoad={() => {
              // logger.log('Banner image loaded successfully:', shop.bannerUrl || '/en/images/lemougoubannerimage.jpeg');
            }}
            onError={(e: any) => {
              if (process.env.NODE_ENV === 'development') {
                logger.warn('Banner image failed to load:', shop.bannerUrl);
              }
              const target = e.currentTarget as HTMLImageElement;
              if (target) {
                target.style.display = 'none';
                const fallback =
                  target.parentElement?.querySelector('.banner-fallback');
                if (fallback) {
                  (fallback as HTMLElement).style.display = 'flex';
                }
              }
            }}
          />
          {/* Banner fallback */}
          <div
            className='banner-fallback absolute inset-0 bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-white font-bold text-xl'
            style={{ display: 'none' }}
          >
            {shop.name.charAt(0).toUpperCase()}
          </div>
          <div className='absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent' />

          {/* Logo - Well visible at bottom left corner */}
          <div className='absolute -bottom-2 left-2 w-20 h-20 border-4 border-white dark:border-gray-900  overflow-visible bg-white dark:bg-gray-900 shadow-2xl '>
            {shop.logoUrl ? (
              <OptimizedImage
                src={shop.logoUrl}
                alt={`${shop.name} logo`}
                fill
                className='object-cover w-full h-full rounded-2xl'
                sizes='64px'
                priority={true}
                onLoad={() => {
                  // logger.log('Logo image loaded successfully:', shop.logoUrl);
                }}
                onError={(e: any) => {
                  if (process.env.NODE_ENV === 'development') {
                    logger.warn('Logo image failed to load:', shop.logoUrl);
                  }
                  const target = e.currentTarget as HTMLImageElement;
                  if (target) {
                    target.style.display = 'none';
                    const fallback =
                      target.parentElement?.querySelector('.logo-fallback');
                    if (fallback) {
                      (fallback as HTMLElement).style.display = 'flex';
                    }
                  }
                }}
              />
            ) : null}
            <div
              className='logo-fallback w-full h-full flex items-center justify-center text-3xl bg-gradient-to-br from-orange-500 to-red-500 text-white font-bold shadow-inner'
              style={{ display: shop.logoUrl ? 'none' : 'flex' }}
            >
              {shop.name.charAt(0).toUpperCase()}
            </div>
          </div>

          {/* Action Buttons */}
          <div className='absolute top-1 left-4 flex gap-2 z-10'>
            <ActionButton
              onClick={handleFollow}
              className={`p-2 rounded-full shadow-md transition-all duration-200 dark:bg-white ${
                isFollowed
                  ? 'bg-red-500 text-white'
                  : 'bg-white text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Heart
                className={`w-4 h-4 ${isFollowed ? 'fill-current' : ''}`}
              />
            </ActionButton>
            <ActionButton
              onClick={handleShare}
              className='p-2 rounded-full bg-white text-gray-900 hover:bg-gray-100 shadow-md transition-all duration-200 dark:bg-white'
            >
              <Share2 className='w-4 h-4' />
            </ActionButton>
            <ActionButton
              onClick={e => {
                e.stopPropagation();
                setShowInfo(true);
              }}
              className='p-2 rounded-full bg-white text-gray-900 hover:bg-gray-100 shadow-md transition-all duration-200 dark:bg-white'
            >
              <MessageCircle className='w-4 h-4' />
            </ActionButton>
          </div>
        </div>

        {/* Content */}
        <div className='p-5 pt-8'>
          {/* Shop Name and Category - With spacing for logo */}
          <div className='mb-4'>
            <h3 className='text-xl font-bold text-gray-900 dark:text-white mb-2 line-clamp-1 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors leading-tight'>
              {shop.name}
            </h3>
            <div className='flex items-center gap-2 flex-wrap'>
              <Badge
                variant='secondary'
                className='text-xs font-medium px-2.5 py-0.5'
              >
                {shop.categories?.[0] || 'General'}
              </Badge>
              {shop.isVerified && (
                <Badge className='bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 text-xs px-2.5 py-0.5'>
                  <Star className='w-3 h-3 mr-1 fill-current' />
                  Verified
                </Badge>
              )}
            </div>
          </div>

          {/* Description */}
          <p className='text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2 leading-relaxed'>
            {shop.description}
          </p>

          {/* Stats - Compact */}
          <div className='flex items-center gap-4 mb-4 pb-4 border-b border-gray-200 dark:border-gray-700'>
            <div className='flex items-center gap-1'>
              <Star className='w-4 h-4 text-yellow-500 fill-current' />
              <span className='text-sm font-bold text-gray-900 dark:text-white'>
                {shop.rating.toFixed(1)}
              </span>
              <span className='text-xs text-gray-500'>
                ({shop.reviewsCount || 0})
              </span>
            </div>
            <div className='flex items-center gap-1'>
              <Users className='w-4 h-4 text-gray-500' />
              <span className='text-sm font-semibold text-gray-700 dark:text-gray-300'>
                {shop.followersCount || 0}
              </span>
            </div>
            <div className='flex items-center gap-1 ml-auto'>
              <span className='text-xs font-medium text-gray-600 dark:text-gray-400'>
                {shop.productsCount || 0} products
              </span>
            </div>
          </div>

          {/* Action Button - Single CTA */}
          <div className='flex gap-2'>
            <Button
              onClick={e => {
                e.stopPropagation();
                handleView();
              }}
              className='flex-1 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-200'
              size='sm'
            >
              <Eye className='w-4 h-4 mr-2' />
              {t('shops.viewShop')}
            </Button>
          </div>
        </div>
        {/* Shop Info Modal */}
        {showInfo && (
          <ShopInfoModal
            isOpen={showInfo}
            onClose={() => setShowInfo(false)}
            shop={
              {
                id: shop.id,
                name: shop.name,
                description: shop.description,
                logoUrl: shop.logoUrl,
                bannerUrl: shop.bannerUrl,
                categories: shop.categories || [],
                status: shop.status,
                rating: shop.rating,
                reviewsCount: shop.reviewsCount,
                followersCount: shop.followersCount,
                productsCount: shop.productsCount,
                contactInfo: shop.contactInfo,
              } as any
            }
          />
        )}
      </div>
    );
  }
);

ShopCard.displayName = 'ShopCard';
