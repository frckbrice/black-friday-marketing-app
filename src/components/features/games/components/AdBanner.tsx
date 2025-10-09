'use client';

import { ExternalLink, X } from 'lucide-react';
import Image from 'next/image';
import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ErrorBoundary from '../../../performance/ErrorBoundary';

interface AdBannerProps {
  type: 'horizontal' | 'vertical' | 'square' | 'wide';
  title: string;
  description: string;
  imageUrl?: string;
  ctaText: string;
  ctaUrl: string;
  company: {
    name: string;
    logo?: string;
  };
  onClose?: () => void;
  className?: string;
  autoScroll?: boolean;
  scrollInterval?: number;
}

export const AdBanner = ({
  type,
  title,
  description,
  imageUrl,
  ctaText,
  ctaUrl,
  company,
  onClose,
  className = '',
  autoScroll = true,
  scrollInterval = 4000,
}: AdBannerProps) => {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

  // Only use BlackFriday logo for consistent UX
  const bannerImages = useMemo(() => {
    return ['/images/blackfriday_logo.jpeg'];
  }, []);

  // Memoize callbacks to prevent unnecessary re-renders
  const handleClose = useCallback(() => {
    setIsVisible(false);
    onClose?.();
  }, [onClose]);

  const handleClick = useCallback(() => {
    // window.open(ctaUrl, '_blank', 'noopener,noreferrer');
    // Track ad click (in production, send to analytics)
    // console.log('Ad clicked:', { company: company.name, title, ctaUrl });
  }, [ctaUrl, company.name, title]);

  // Memoize layout classes - reduced heights for better layout
  const layoutClasses = useMemo(() => {
    switch (type) {
      case 'horizontal':
        return 'min-h-32 sm:min-h-40';
      case 'vertical':
        return 'min-h-48 sm:min-h-64';
      case 'square':
        return 'aspect-square min-h-40';
      case 'wide':
        return 'min-h-40 sm:min-h-52';
      default:
        return 'min-h-32 sm:min-h-40';
    }
  }, [type]);

  if (!isVisible) return null;

  const ErrorFallback = ({ retry }: { error?: Error; retry: () => void }) => (
    <div className='mb-16 p-8 bg-red-50 dark:bg-red-900/20 rounded-lg text-center'>
      <p className='text-red-600 dark:text-red-400 mb-4'>
        {t('adBanner.failedToLoad')}
      </p>
      <button
        onClick={retry}
        className='px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700'
      >
        {t('adBanner.tryAgain')}
      </button>
    </div>
  );

  return (
    <ErrorBoundary fallback={ErrorFallback}>
      <article
        className={`group relative bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl overflow-hidden border-2 border-blue-200 dark:border-blue-800 hover:border-blue-300 dark:hover:border-blue-700 transition-all duration-300 cursor-pointer touch-manipulation ${className}`}
        onClick={handleClick}
        role='banner'
        aria-label={`Advertisement: ${title}`}
        style={
          {
            // Add shimmer animation keyframes
            '--shimmer': 'shimmer 3s ease-in-out infinite',
          } as React.CSSProperties
        }
      >
        {/* Add CSS animation styles */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
            @keyframes shimmer {
              0% {
                transform: translateX(-100%);
              }
              100% {
                transform: translateX(100%);
              }
            }
          `,
          }}
        />

        {/* Single BlackFriday Logo Image */}
        {bannerImages.length > 0 && failedImages.size < bannerImages.length ? (
          <div className={`relative overflow-hidden ${layoutClasses}`}>
            <div className='w-full h-full relative'>
              {/* BlackFriday Logo with enhanced effects */}
              {!failedImages.has('/images/blackfriday_logo.jpeg') ? (
                <div className='relative w-full h-full overflow-hidden bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/10 dark:to-red-900/10'>
                  <Image
                    src='/images/blackfriday_logo.jpeg'
                    alt='BlackFriday Logo'
                    width={800}
                    height={400}
                    className='w-full h-full transition-all duration-500 ease-out group-hover:scale-110 object-contain p-8'
                    onError={() => {
                      setFailedImages(
                        prev =>
                          new Set(prev.add('/images/blackfriday_logo.jpeg'))
                      );
                    }}
                    onLoad={() => {
                      // BlackFriday logo loaded successfully
                    }}
                    priority={true}
                    unoptimized={true}
                  />
                  {/* Special treatment for BlackFriday logo */}
                  <div className='absolute inset-0 bg-gradient-to-t from-orange-500/5 to-transparent' />
                  <div className='absolute top-4 left-4 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg'>
                    BlackFriday
                  </div>
                </div>
              ) : (
                /* Fallback native img if Image fails */
                <div className='relative w-full h-full overflow-hidden bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/10 dark:to-red-900/10'>
                  <img
                    src='/images/blackfriday_logo.jpeg'
                    alt='BlackFriday Logo'
                    className='w-full h-full transition-all duration-500 ease-out group-hover:scale-110 object-contain p-8'
                    onError={e => {
                      e.currentTarget.style.display = 'none';
                    }}
                    onLoad={() => {
                      // Native img loaded successfully
                    }}
                  />
                  {/* Special treatment for BlackFriday logo */}
                  <div className='absolute inset-0 bg-gradient-to-t from-orange-500/5 to-transparent' />
                  <div className='absolute top-4 left-4 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg'>
                    BlackFriday
                  </div>
                </div>
              )}

              {/* Animated overlay for visual appeal */}
              <div
                className='absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500'
                style={{
                  animation: 'var(--shimmer)',
                }}
              />

              {/* Subtle border glow effect */}
              <div className='absolute inset-0 border-2 border-transparent group-hover:border-white/20 transition-colors duration-500 rounded-lg' />
            </div>

            {/* Light overlay for better text readability */}
            <div className='absolute inset-0 bg-black/10 group-hover:bg-black/5 transition-colors duration-300' />

            {/* No scroll indicators needed for single image */}
          </div>
        ) : (
          // Fallback gradient background when no images available
          <div
            className={`bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 ${layoutClasses}`}
          >
            <div className='flex items-center justify-center h-full'>
              <div className='text-center p-4'>
                <div className='w-16 h-16 mx-auto mb-4 bg-orange-500 rounded-full flex items-center justify-center'>
                  <span className='text-2xl font-bold text-white'>BF</span>
                </div>
                <h3 className='text-lg font-bold text-gray-800 dark:text-gray-200'>
                  BlackFriday
                </h3>
              </div>
            </div>
          </div>
        )}

        {/* Sponsored Label */}
        <div className='absolute top-2 left-2 z-20'>
          <div className='bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full shadow-sm backdrop-blur-sm'>
            {t('adBanner.ad')}
          </div>
        </div>

        {/* Close Button */}
        {onClose && (
          <button
            onClick={e => {
              e.stopPropagation();
              handleClose();
            }}
            className='absolute top-2 right-2 z-20 w-6 h-6 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center transition-colors backdrop-blur-sm'
            aria-label={t('adBanner.closeAd')}
          >
            <X className='w-3 h-3' />
          </button>
        )}

        {/* Content Section - Now overlaid on the image */}
        <div className='absolute inset-0 z-10 p-3 sm:p-4 flex flex-col justify-end bg-gradient-to-t from-black/20 via-black/10 to-transparent'>
          {/* Company Info */}
          <div className='flex items-center mb-1 sm:mb-2'>
            {company.logo && (
              <div className='w-5 h-5 sm:w-6 sm:h-6 rounded-full overflow-hidden mr-2 bg-white shadow-sm'>
                <Image
                  src={company.logo}
                  alt={`${company.name} logo`}
                  width={20}
                  height={20}
                  className='object-cover'
                />
              </div>
            )}
            <span className='text-xs text-white font-semibold backdrop-blur-sm bg-black/20 px-2 py-1 rounded-full drop-shadow-lg'>
              {company.name}
            </span>
          </div>

          {/* Title */}
          <h3 className='font-bold text-white mb-1 line-clamp-2 group-hover:text-blue-200 transition-colors text-sm sm:text-base drop-shadow-2xl'>
            {title}
          </h3>

          {/* Description */}
          <p className='text-xs sm:text-sm text-white mb-2 sm:mb-3 line-clamp-2 drop-shadow-lg'>
            {description}
          </p>

          {/* CTA Button */}
          <div className='flex items-center justify-between'>
            <button
              onClick={e => {
                e.stopPropagation();
                handleClick();
              }}
              className='inline-flex items-center px-3 sm:px-4 py-1.5 sm:py-2 bg-white/90 hover:bg-white text-gray-900 text-xs sm:text-sm font-semibold rounded-lg transition-colors shadow-lg backdrop-blur-sm'
              aria-label={ctaText}
            >
              {ctaText}
              <ExternalLink className='w-3 h-3 ml-1' />
            </button>

            {type === 'horizontal' && (
              <div className='text-xs text-white/70 backdrop-blur-sm bg-black/20 px-2 py-1 rounded-full'>
                {t('adBanner.sponsored')}
              </div>
            )}
          </div>
        </div>

        {/* Hover Effect */}
        <div className='absolute inset-0 bg-gradient-to-r from-blue-600/5 to-indigo-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-5' />
      </article>
    </ErrorBoundary>
  );
};

export default React.memo(AdBanner);

export function AdBannerSkeleton({
  type,
  className = '',
}: {
  type: 'horizontal' | 'vertical' | 'square' | 'wide';
  className?: string;
}) {
  const getLayoutClasses = () => {
    switch (type) {
      case 'horizontal':
        return 'min-h-40 sm:min-h-48';
      case 'vertical':
        return 'min-h-64 sm:min-h-80';
      case 'square':
        return 'aspect-square min-h-48';
      case 'wide':
        return 'min-h-48 sm:min-h-64';
      default:
        return 'min-h-40 sm:min-h-48';
    }
  };

  return (
    <div
      className={`bg-gray-100 dark:bg-gray-800 rounded-2xl animate-pulse relative ${getLayoutClasses()} ${className}`}
    >
      {/* Background skeleton */}
      <div className='absolute inset-0 bg-gray-200 dark:bg-gray-700 rounded-2xl' />

      {/* Content skeleton overlaid */}
      <div className='relative z-10 h-full p-4 flex flex-col justify-end bg-gradient-to-t from-black/10 to-transparent'>
        <div className='space-y-3'>
          <div className='h-3 bg-white/30 rounded w-1/4' />
          <div className='h-4 bg-white/30 rounded w-3/4' />
          <div className='h-3 bg-white/30 rounded w-full' />
          <div className='h-8 bg-white/30 rounded w-1/3' />
        </div>
      </div>
    </div>
  );
}
