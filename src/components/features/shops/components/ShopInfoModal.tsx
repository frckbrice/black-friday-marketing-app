'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Calendar,
  ExternalLink,
  Globe,
  Mail,
  MessageCircle,
  Phone,
  Star,
  Store,
  Users,
  Verified,
  X,
} from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Shop } from '../../../../types';
import OptimizedImage from '../../../performance/OptimizedImage';

interface ShopInfoModalProps {
  shop:
    | (Shop & {
        contactPhone?: string;
        contactEmail?: string;
        website?: string;
      })
    | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ShopInfoModal = React.memo<ShopInfoModalProps>(
  function ShopInfoModal({ shop, isOpen, onClose }) {
    const { t } = useTranslation();

    if (!shop) return null;

    const formatDate = (timestamp: number) => {
      return new Date(timestamp).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    };

    const getShopLogo = (logoUrl?: string) => {
      if (!logoUrl) return '/icons/default-shop-logo.png';
      if (logoUrl.startsWith('http')) return logoUrl;
      if (logoUrl.startsWith('/')) return logoUrl;
      return `/uploads/shops/${logoUrl}`;
    };

    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className='sm:max-w-2xl w-[calc(100vw-2rem)] max-h-[90dvh] p-0'>
          <DialogHeader className='relative px-4 py-4 md:px-6 md:py-5 border-b'>
            <button
              onClick={onClose}
              className='absolute -top-2 -right-2 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors'
              aria-label={t('common.close')}
            >
              <X className='w-4 h-4' />
            </button>

            <div className='flex items-start gap-4 mb-1'>
              <div className='relative w-16 h-16 sm:w-20 sm:h-20'>
                <OptimizedImage
                  src={getShopLogo(shop.logoUrl)}
                  alt={`${shop.name} logo`}
                  fill
                  className='rounded-xl w-full h-full border-2 border-gray-200 dark:border-gray-700'
                  fallbackSrc='/icons/default-shop-logo.png'
                />
                {shop.isVerified && (
                  <div className='absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-1'>
                    <Verified className='w-4 h-4 text-white' />
                  </div>
                )}
              </div>

              <div className='flex-1'>
                <DialogTitle className='text-xl font-bold text-gray-900 dark:text-white mb-2'>
                  {shop.name}
                </DialogTitle>
                <DialogDescription className='text-gray-600 dark:text-gray-400 mb-3'>
                  {shop.description || t('shops.noDescription')}
                </DialogDescription>

                <div className='flex items-center gap-4'>
                  <div className='flex items-center gap-1'>
                    <Star className='w-4 h-4 text-yellow-500 fill-current' />
                    <span className='text-sm font-medium'>
                      {shop.rating?.toFixed(1) || '4.5'}
                    </span>
                    <span className='text-xs text-gray-500'>
                      ({shop.reviewsCount || 0} {t('common.reviews')})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </DialogHeader>

          <div className='flex flex-col max-h-[90dvh]'>
            <div className='flex-1 overflow-y-auto px-4 py-4 md:p-6 space-y-6'>
              {/* Contact Information */}
              <div className='bg-gray-50 dark:bg-gray-800 rounded-lg p-4'>
                <h3 className='font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2'>
                  <Phone className='w-4 h-4' />
                  {t('shops.contactInfo')}
                </h3>

                <div className='space-y-2'>
                  {shop.contactInfo?.email && (
                    <div className='flex items-center gap-2 text-sm'>
                      <Mail className='w-4 h-4 text-gray-500' />
                      <a
                        href={`mailto:${shop.contactInfo.email}`}
                        className='text-blue-600 hover:text-blue-700 dark:text-blue-400'
                      >
                        {shop.contactInfo.email}
                      </a>
                    </div>
                  )}

                  {shop.contactPhone && (
                    <div className='flex items-center gap-2 text-sm'>
                      <Phone className='w-4 h-4 text-gray-500' />
                      <Link
                        href={`tel:${shop.contactPhone}`}
                        className='text-blue-600 hover:text-blue-700 dark:text-blue-400'
                      >
                        {shop.contactPhone}
                      </Link>
                    </div>
                  )}

                  {/* WhatsApp using phone number (all phone numbers are WhatsApp numbers) */}
                  {shop.contactPhone && (
                    <div className='flex items-center gap-2 text-sm'>
                      <MessageCircle className='w-4 h-4 text-green-500' />
                      <Link
                        href={`https://wa.me/${shop.contactPhone.replace(/[^0-9]/g, '')}`}
                        target='_blank'
                        rel='noopener noreferrer'
                        className='text-green-600 hover:text-green-700 dark:text-green-400 flex items-center gap-1'
                      >
                        WhatsApp: {shop.contactPhone}
                        <ExternalLink className='w-3 h-3' />
                      </Link>
                    </div>
                  )}

                  {shop?.website && (
                    <div className='flex items-center gap-2 text-sm'>
                      <Globe className='w-4 h-4 text-gray-500' />
                      <Link
                        href={shop.website}
                        target='_blank'
                        rel='noopener noreferrer'
                        className='text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1'
                      >
                        {t('shops.visitWebsite')}
                        <ExternalLink className='w-3 h-3' />
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* Shop Statistics - Hidden on mobile */}
              <div className='hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4'>
                <div className='text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg'>
                  <Store className='w-6 h-6 mx-auto mb-1 text-blue-600 dark:text-blue-400' />
                  <div className='text-lg font-bold text-gray-900 dark:text-white'>
                    {shop.productsCount || 0}
                  </div>
                  <div className='text-xs text-gray-600 dark:text-gray-400'>
                    {t('shops.products')}
                  </div>
                </div>

                <div className='text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg'>
                  <Users className='w-6 h-6 mx-auto mb-1 text-green-600 dark:text-green-400' />
                  <div className='text-lg font-bold text-gray-900 dark:text-white'>
                    {shop.followersCount || 0}
                  </div>
                  <div className='text-xs text-gray-600 dark:text-gray-400'>
                    {t('shops.followers')}
                  </div>
                </div>

                <div className='text-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg'>
                  <Star className='w-6 h-6 mx-auto mb-1 text-yellow-600 dark:text-yellow-400' />
                  <div className='text-lg font-bold text-gray-900 dark:text-white'>
                    {shop.rating?.toFixed(1) || '4.5'}
                  </div>
                  <div className='text-xs text-gray-600 dark:text-gray-400'>
                    {t('shops.rating')}
                  </div>
                </div>

                <div className='text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg'>
                  <Calendar className='w-6 h-6 mx-auto mb-1 text-purple-600 dark:text-purple-400' />
                  <div className='text-lg font-bold text-gray-900 dark:text-white'>
                    {(() => {
                      // Handle different timestamp formats (Firestore timestamp, milliseconds, seconds)
                      if (!shop.createdAt) return new Date().getFullYear();

                      let date: Date;

                      // If it's a Firestore timestamp object (has seconds property)
                      if (
                        typeof shop.createdAt === 'object' &&
                        shop.createdAt !== null &&
                        'seconds' in shop.createdAt
                      ) {
                        const timestampObj = shop.createdAt as any;
                        date = new Date(timestampObj.seconds * 1000);
                      }
                      // If it's a number (timestamp)
                      else if (typeof shop.createdAt === 'number') {
                        // Handle both milliseconds and seconds timestamps
                        const timestamp =
                          shop.createdAt < 1e10
                            ? shop.createdAt * 1000
                            : shop.createdAt;
                        date = new Date(timestamp);
                      }
                      // If it's a string
                      else if (typeof shop.createdAt === 'string') {
                        date = new Date(shop.createdAt);
                      }
                      // Fallback
                      else {
                        date = new Date();
                      }

                      // Validate the date and return year
                      const year = date.getFullYear();
                      return !isNaN(year) &&
                        year > 1900 &&
                        year <= new Date().getFullYear()
                        ? year
                        : new Date().getFullYear();
                    })()}
                  </div>
                  <div className='text-xs text-gray-600 dark:text-gray-400'>
                    {t('shops.since')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }
);
