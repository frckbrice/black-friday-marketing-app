'use client';

import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../../globals';
import OptimizedImage from '../../../performance/OptimizedImage';
import { VendorBanner as Banner } from '../../shops/api/types';

// Extended interface to match component usage
interface ExtendedBanner extends Banner {
  type?: 'VENDOR_PROMOTION' | 'PRODUCT_HIGHLIGHT';
  link?: string; // For backward compatibility
}

interface VendorBannerProps {
  banners: ExtendedBanner[];
  onBannerClick?: (bannerId: string) => void;
  className?: string;
}

export const VendorBanner = React.memo<VendorBannerProps>(
  function VendorBanner({ banners = [], onBannerClick, className = '' }) {
    const { t } = useTranslation();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isAutoPlaying, setIsAutoPlaying] = useState(true);
    const [mounted, setMounted] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      setMounted(true);
    }, []);

    // Auto-rotate banners
    useEffect(() => {
      if (!mounted || !isAutoPlaying || banners.length < 1) return;

      intervalRef.current = setInterval(() => {
        setCurrentIndex(prev => (prev + 1) % banners.length);
      }, 5000); // Change every 5 seconds

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }, [mounted, isAutoPlaying, banners.length]);

    const goToSlide = useCallback((index: number) => {
      setCurrentIndex(index);
      setIsAutoPlaying(false);

      // Resume auto-play after 10 seconds
      setTimeout(() => setIsAutoPlaying(true), 10000);
    }, []);

    const goToPrevious = useCallback(() => {
      const newIndex =
        currentIndex === 0 ? banners.length - 1 : currentIndex - 1;
      goToSlide(newIndex);
    }, [currentIndex, banners.length, goToSlide]);

    const goToNext = useCallback(() => {
      const newIndex = (currentIndex + 1) % banners.length;
      goToSlide(newIndex);
    }, [currentIndex, banners.length, goToSlide]);

    const handleBannerClick = useCallback(
      (banner: Banner) => {
        // Track banner click
        if (typeof window !== 'undefined') {
          //TODO: This would normally be sent to analytics
          // console.log('Banner clicked:', banner.id);
        }

        // Call the onBannerClick prop if provided
        if (onBannerClick) {
          onBannerClick(banner.id);
        }
      },
      [onBannerClick]
    );

    // Debug logging
    // console.log('VendorBanner render:', {
    //   mounted,
    //   bannersLength: banners,
    //   currentIndex,
    //   isAutoPlaying,
    // });

    if (!mounted || banners.length === 0) {
      // console.log('VendorBanner: No banners to display', {
      //   mounted,
      //   bannersLength: banners.length,
      // });
      return (
        <div
          className={`relative h-48 sm:h-56 lg:h-72 xl:h-80 bg-gradient-to-r from-orange-100 to-red-100 dark:from-orange-900/20 dark:to-red-900/20 rounded-2xl overflow-hidden animate-pulse ${className}`}
        >
          <div className='absolute inset-0 flex items-center justify-center'>
            <div className='text-center'>
              <div className='w-16 h-4 bg-gray-300 dark:bg-gray-600 rounded mb-2 mx-auto' />
              <div className='w-24 h-3 bg-gray-200 dark:bg-gray-700 rounded mx-auto' />
              <p className='text-xs text-gray-500 mt-2'>
                Debug: mounted={mounted ? 'true' : 'false'}, banners=
                {banners.length}
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={`${className}`}>
        <div
          ref={containerRef}
          className='relative h-48 sm:h-56 lg:h-72 xl:h-80 overflow-hidden rounded-2xl shadow-xl group'
          onMouseEnter={() => setIsAutoPlaying(false)}
          onMouseLeave={() => setIsAutoPlaying(true)}
        >
          {/* Banner Content */}
          <div className='relative w-full h-full'>
            {banners.map((banner, index) => (
              <div
                key={banner.id}
                className={`absolute inset-0 transition-all duration-1000 ease-in-out ${
                  index === currentIndex
                    ? 'opacity-100 scale-100'
                    : 'opacity-0 scale-105'
                }`}
              >
                {/* Background Image */}
                <div className='absolute inset-0 w-full h-full'>
                  <OptimizedImage
                    src={banner.imageUrl}
                    alt={banner.title}
                    fill
                    className='object-cover w-full h-full  transition-transform duration-500 group-hover:scale-102'
                    priority={index === 0}
                    sizes='(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 70vw'
                    quality={75}
                    onError={e => {
                      // Fallback to a default banner image if the original fails to load
                      const target = e.target as HTMLImageElement;
                      if (target.src !== '/images/default-shop-banner.png') {
                        target.src = '/images/default-shop-banner.png';
                      }
                    }}
                  />
                  <div className='absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent' />
                </div>

                {/* Content */}
                <div className='relative z-10 h-full flex items-center p-4 sm:p-6 lg:p-8 xl:p-10'>
                  <div className='flex-1 max-w-2xl'>
                    <div className='flex items-center gap-2 mb-3'>
                      {banner.type === 'VENDOR_PROMOTION' && (
                        <div className='bg-orange-500 text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center shadow-lg'>
                          <Star className='w-3 h-3 mr-1' />
                          {t('marketplace.vendorPromotion')}
                        </div>
                      )}
                      {banner.type === 'PRODUCT_HIGHLIGHT' && (
                        <div className='bg-green-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg'>
                          {t('marketplace.featured')}
                        </div>
                      )}
                    </div>

                    <h2 className='text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-white mb-3 line-clamp-2 leading-tight'>
                      {banner.title}
                    </h2>

                    {/* <p className='text-gray-200 text-sm sm:text-base mb-4 line-clamp-2 max-w-md'>
                    {banner.description}
                  </p> */}

                    {/* <div className='flex flex-col gap-2 mt-20' /> */}

                    {/* {(banner.link || banner.linkUrl) && (
                    <Link
                      href={banner.link || banner.linkUrl || '#'}
                      onClick={() => handleBannerClick(banner)}
                      className='inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white px-4 py-2 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 group/btn'
                    >
                      <span>{t('marketplace.shopNow')}</span>
                      <ExternalLink className='w-4 h-4 group-hover/btn:translate-x-0.5 transition-transform' />
                    </Link>
                  )} */}
                  </div>

                  {/* Shop Logo (if it's a vendor promotion) */}
                  {banner.type === 'VENDOR_PROMOTION' && banner.shopId && (
                    <div className='hidden sm:block ml-4'>
                      <div className='w-16 h-16 lg:w-20 lg:h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center'>
                        <div className='w-12 h-12 lg:w-16 lg:h-16 bg-white rounded-full flex items-center justify-center'>
                          {/* This would be the shop logo */}
                          <div className='text-xl lg:text-2xl'>🏪</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Navigation Arrows */}
          {banners.length > 1 && (
            <>
              <button
                onClick={goToPrevious}
                className='absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 z-20 hover:scale-110'
                aria-label={t('marketplace.previousBanner')}
              >
                <ChevronLeft className='w-5 h-5 sm:w-6 sm:h-6' />
              </button>

              <button
                onClick={goToNext}
                className='absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 z-20 hover:scale-110'
                aria-label={t('marketplace.nextBanner')}
              >
                <ChevronRight className='w-5 h-5 sm:w-6 sm:h-6' />
              </button>
            </>
          )}

          {/* Desktop Dots Indicator - Inside banner */}
          {banners.length > 1 && (
            <div className='hidden sm:flex absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 space-x-2 sm:space-x-3 z-20'>
              {banners.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToSlide(index)}
                  className={`w-2 h-2 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 rounded-full transition-all duration-300 ${
                    index === currentIndex
                      ? 'bg-white scale-125 shadow-lg'
                      : 'bg-white/50 hover:bg-white/80 hover:scale-110'
                  }`}
                  aria-label={`${t('marketplace.goToSlide')} ${index + 1}`}
                />
              ))}
            </div>
          )}

          {/* Auto-play Indicator */}
          {isAutoPlaying && banners.length > 1 && (
            <div className='absolute top-3 right-3 w-2 h-2 bg-green-400 rounded-full animate-pulse opacity-60' />
          )}
        </div>

        {/* Mobile Dots Indicator - Below banner */}
        {banners.length > 1 && (
          <div className='flex sm:hidden justify-center space-x-2 mt-3'>
            {banners.map((_, index) => (
              <Button
                key={index}
                onClick={() => goToSlide(index)}
                className={`rounded-full transition-all duration-300 ${
                  index === currentIndex
                    ? '!bg-white/70 scale-110 shadow-md'
                    : '!bg-white/40 hover:bg-white/70'
                }`}
                aria-label={`${t('marketplace.goToSlide')} ${index + 1}`}
                style={{
                  width: '8px',
                  height: '8px',
                }}
              >
                <span className='sr-only'>{`${t('marketplace.goToSlide')} ${index + 1}`}</span>
              </Button>
            ))}
          </div>
        )}
      </div>
    );
  }
);
