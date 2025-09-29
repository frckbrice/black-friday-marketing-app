// 'use client';

// import { ExternalLink, X } from 'lucide-react';
// import React, { useCallback, useMemo, useState } from 'react';
// import { useTranslation } from 'react-i18next';
// import ErrorBoundary from '../../../performance/ErrorBoundary';
// import OptimizedImage from '../../../performance/OptimizedImage';

// interface AdBannerProps {
//   type: 'horizontal' | 'vertical' | 'square' | 'wide';
//   title: string;
//   description: string;
//   imageUrl?: string;
//   ctaText: string;
//   ctaUrl: string;
//   company: {
//     name: string;
//     logo?: string;
//   };
//   onClose?: () => void;
//   className?: string;
// }

// export const AdBanner = ({
//   type,
//   title,
//   description,
//   imageUrl,
//   ctaText,
//   ctaUrl,
//   company,
//   onClose,
//   className = '',
// }: AdBannerProps) => {
//   const { t } = useTranslation();
//   const [isVisible, setIsVisible] = useState(true);
//   const [imageError, setImageError] = useState(false);

//   // Memoize callbacks to prevent unnecessary re-renders
//   const handleClose = useCallback(() => {
//     setIsVisible(false);
//     onClose?.();
//   }, [onClose]);

//   // console.log('AdBanner imageUrl', imageUrl);
//   const handleClick = useCallback(() => {
//     // window.open(ctaUrl, '_blank', 'noopener,noreferrer');

//     // Track ad click (in production, send to analytics)
//     // console.log('Ad clicked:', { company: company.name, title, ctaUrl });
//   }, [ctaUrl, company.name, title]);

//   // Memoize layout and image classes
//   const layoutClasses = useMemo(() => {
//     switch (type) {
//       case 'horizontal':
//         return 'flex-row items-center min-h-32 sm:min-h-40';
//       case 'vertical':
//         return 'flex-col h-48 sm:h-64';
//       case 'square':
//         return 'flex-col aspect-square';
//       case 'wide':
//         return 'flex-row items-center sm:h-56';
//       default:
//         return 'flex-row items-center min-h-32 sm:min-h-40';
//     }
//   }, [type]);

//   const imageClasses = useMemo(() => {
//     switch (type) {
//       case 'horizontal':
//         return 'w-32 sm:w-40 h-32 sm:h-40 flex-shrink-0';
//       case 'vertical':
//         return 'w-full h-32 sm:h-40';
//       case 'square':
//         return 'w-full flex-1';
//       case 'wide':
//         return 'w-full h-40 sm:h-48 flex-1';
//       default:
//         return 'w-32 sm:w-40 h-32 sm:h-40 flex-shrink-0';
//     }
//   }, [type]);

//   if (!isVisible) return null;

//   const ErrorFallback = ({ retry }: { error?: Error; retry: () => void }) => (
//     <div className='mb-16 p-8 bg-red-50 dark:bg-red-900/20 rounded-lg text-center'>
//       <p className='text-red-600 dark:text-red-400 mb-4'>
//         {t('adBanner.failedToLoad')}
//       </p>
//       <button
//         onClick={retry}
//         className='px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700'
//       >
//         {t('adBanner.tryAgain')}
//       </button>
//     </div>
//   );

//   return (
//     <ErrorBoundary fallback={ErrorFallback}>
//       <article
//         className={`group relative bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl overflow-hidden border-2 border-blue-200 dark:border-blue-800 hover:border-blue-300 dark:hover:border-blue-700 transition-all duration-300 cursor-pointer ${layoutClasses} ${className}`}
//         onClick={handleClick}
//         role='banner'
//         aria-label={`Advertisement: ${title}`}
//       >
//         {/* Sponsored Label */}
//         <div className='absolute top-2 left-2 z-20'>
//           <div className='bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full shadow-sm'>
//             {t('adBanner.ad')}
//           </div>
//         </div>

//         {/* Close Button */}
//         {onClose && (
//           <button
//             onClick={e => {
//               e.stopPropagation();
//               handleClose();
//             }}
//             className='absolute top-2 right-2 z-20 w-6 h-6 bg-black/20 hover:bg-black/40 text-white rounded-full flex items-center justify-center transition-colors'
//             aria-label={t('adBanner.closeAd')}
//           >
//             <X className='w-3 h-3' />
//           </button>
//         )}

//         {/* Image Section */}
//         {imageUrl && !imageError && (
//           <div
//             className={`relative overflow-hidden bg-gray-200 dark:bg-gray-700 rounded-l-2xl ${imageClasses}`}
//           >
//             <OptimizedImage
//               src={imageUrl}
//               alt={title}
//               fill
//               sizes="(max-width: 768px) 200px, 400px"
//               className='object-cover group-hover:scale-105 transition-transform duration-300 !opacity-100 w-full h-full'
//               onError={() => {
//                 console.error('AdBanner OptimizedImage failed to load:', imageUrl);
//                 setImageError(true);
//               }}
//               onLoad={() => {
//                 // console.log('AdBanner OptimizedImage loaded successfully:', imageUrl);
//               }}
//               lazy={false}
//               priority={true}
//             />

//             {/* Overlay */}
//             <div className='absolute inset-0 bg-gradient-to-r from-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300' />
//           </div>
//         )}

//         {/* Content Section */}
//         <div className='flex-1 p-3 sm:p-4 flex flex-col justify-center'>
//           {/* Company Info */}
//           <div className='flex items-center mb-1 sm:mb-2'>
//             {company.logo && (
//               <div className='w-5 h-5 sm:w-6 sm:h-6 rounded-full overflow-hidden mr-2 bg-white'>
//                 <OptimizedImage
//                   src={company.logo}
//                   alt={`${company.name} logo`}
//                   width={20}
//                   height={20}
//                   className='object-cover'
//                   lazy={true}
//                 />
//               </div>
//             )}
//             <span className='text-xs text-blue-600 dark:text-blue-400 font-semibold'>
//               {company.name}
//             </span>
//           </div>

//           {/* Title */}
//           <h3 className='font-bold text-gray-900 dark:text-white mb-1 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors text-sm sm:text-base'>
//             {title}
//           </h3>

//           {/* Description */}
//           <p className='text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-2 sm:mb-3 line-clamp-2'>
//             {description}
//           </p>

//           {/* CTA Button */}
//           <div className='flex items-center justify-between'>
//             <button
//               onClick={e => {
//                 e.stopPropagation();
//                 handleClick();
//               }}
//               className='inline-flex items-center px-3 sm:px-4 py-1.5 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors'
//               aria-label={ctaText}
//             >
//               {ctaText}
//               <ExternalLink className='w-3 h-3 ml-1' />
//             </button>

//             {type === 'horizontal' && (
//               <div className='text-xs text-gray-400'>
//                 {t('adBanner.sponsored')}
//               </div>
//             )}
//           </div>
//         </div>

//         {/* Hover Effect */}
//         <div className='absolute inset-0 bg-gradient-to-r from-blue-600/5 to-indigo-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none' />
//       </article>
//     </ErrorBoundary>
//   );
// };

// export default React.memo(AdBanner);

// export function AdBannerSkeleton({
//   type,
//   className = '',
// }: {
//     type: 'horizontal' | 'vertical' | 'square' | 'wide';
//   className?: string;
// }) {
//   const getLayoutClasses = () => {
//     switch (type) {
//       case 'horizontal':
//         return 'flex-row items-center min-h-32 sm:min-h-40';
//       case 'vertical':
//         return 'flex-col h-64';
//       case 'square':
//         return 'flex-col aspect-square';
//       case 'wide':
//         return 'flex-row items-center h-40 sm:h-48';
//       default:
//         return 'flex-row items-center min-h-32 sm:min-h-40';
//     }
//   };

//   const getImageClasses = () => {
//     switch (type) {
//       case 'horizontal':
//         return 'w-32 sm:w-40 h-32 sm:h-40 flex-shrink-0';
//       case 'vertical':
//         return 'w-full h-40';
//       case 'square':
//         return 'w-full flex-1';
//       case 'wide':
//         return 'w-48 sm:w-56 h-40 sm:h-48 flex-shrink-0';
//       default:
//         return 'w-32 sm:w-40 h-32 sm:h-40 flex-shrink-0';
//     }
//   };

//   return (
//     <div
//       className={`bg-gray-100 dark:bg-gray-800 rounded-2xl animate-pulse ${getLayoutClasses()} ${className}`}
//     >
//       <div
//         className={`bg-gray-200 dark:bg-gray-700 flex-shrink-0 ${getImageClasses()}`}
//       />
//       <div className='flex-1 p-4 space-y-3'>
//         <div className='h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4' />
//         <div className='h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4' />
//         <div className='h-3 bg-gray-200 dark:bg-gray-700 rounded w-full' />
//         <div className='h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3' />
//       </div>
//     </div>
//   );
// }

// 'use client';

// import { ExternalLink, X } from 'lucide-react';
// import React, { useCallback, useMemo, useState } from 'react';
// import { useTranslation } from 'react-i18next';
// import ErrorBoundary from '../../../performance/ErrorBoundary';
// import OptimizedImage from '../../../performance/OptimizedImage';

// interface AdBannerProps {
//   type: 'horizontal' | 'vertical' | 'square' | 'wide';
//   title: string;
//   description: string;
//   imageUrl?: string;
//   ctaText: string;
//   ctaUrl: string;
//   company: {
//     name: string;
//     logo?: string;
//   };
//   onClose?: () => void;
//   className?: string;
// }

// export const AdBanner = ({
//   type,
//   title,
//   description,
//   imageUrl,
//   ctaText,
//   ctaUrl,
//   company,
//   onClose,
//   className = '',
// }: AdBannerProps) => {
//   const { t } = useTranslation();
//   const [isVisible, setIsVisible] = useState(true);
//   const [imageError, setImageError] = useState(false);

//   // Memoize callbacks to prevent unnecessary re-renders
//   const handleClose = useCallback(() => {
//     setIsVisible(false);
//     onClose?.();
//   }, [onClose]);

//   // console.log('AdBanner imageUrl', imageUrl);
//   const handleClick = useCallback(() => {
//     // window.open(ctaUrl, '_blank', 'noopener,noreferrer');

//     // Track ad click (in production, send to analytics)
//     // console.log('Ad clicked:', { company: company.name, title, ctaUrl });
//   }, [ctaUrl, company.name, title]);

//   // Memoize layout classes
//   const layoutClasses = useMemo(() => {
//     switch (type) {
//       case 'horizontal':
//         return 'min-h-32 sm:min-h-40';
//       case 'vertical':
//         return 'h-48 sm:h-64';
//       case 'square':
//         return 'aspect-square';
//       case 'wide':
//         return 'h-32 sm:h-56';
//       default:
//         return 'min-h-32 sm:min-h-40';
//     }
//   }, [type]);

//   if (!isVisible) return null;

//   const ErrorFallback = ({ retry }: { error?: Error; retry: () => void }) => (
//     <div className='mb-16 p-8 bg-red-50 dark:bg-red-900/20 rounded-lg text-center'>
//       <p className='text-red-600 dark:text-red-400 mb-4'>
//         {t('adBanner.failedToLoad')}
//       </p>
//       <button
//         onClick={retry}
//         className='px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700'
//       >
//         {t('adBanner.tryAgain')}
//       </button>
//     </div>
//   );

//   return (
//     <ErrorBoundary fallback={ErrorFallback}>
//       <article
//         className={`group relative bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl overflow-hidden border-2 border-blue-200 dark:border-blue-800 hover:border-blue-300 dark:hover:border-blue-700 transition-all duration-300 cursor-pointer ${layoutClasses} ${className}`}
//         onClick={handleClick}
//         role='banner'
//         aria-label={`Advertisement: ${title}`}
//       >
//         {/* Background Image */}
//         {imageUrl && !imageError && (
//           <div className='absolute inset-0 z-0'>
//             <OptimizedImage
//               src={imageUrl}
//               alt={title}
//               width={800}
//               height={600}
//               sizes="(max-width: 768px) 100vw, 800px"
//               className='object-cover w-full h-full group-hover:scale-105 transition-transform duration-300 !opacity-100'
//               onError={() => {
//                 console.error('AdBanner OptimizedImage failed to load:', imageUrl);
//                 setImageError(true);
//               }}
//               onLoad={() => {
//                 // console.log('AdBanner OptimizedImage loaded successfully:', imageUrl);
//               }}
//               lazy={false}
//               priority={true}
//             />
//             {/* Dark overlay for better text readability */}
//             <div className='absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors duration-300' />
//           </div>
//         )}

//         {/* Sponsored Label */}
//         <div className='absolute top-2 left-2 z-20'>
//           <div className='bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full shadow-sm backdrop-blur-sm'>
//             {t('adBanner.ad')}
//           </div>
//         </div>

//         {/* Close Button */}
//         {onClose && (
//           <button
//             onClick={e => {
//               e.stopPropagation();
//               handleClose();
//             }}
//             className='absolute top-2 right-2 z-20 w-6 h-6 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center transition-colors backdrop-blur-sm'
//             aria-label={t('adBanner.closeAd')}
//           >
//             <X className='w-3 h-3' />
//           </button>
//         )}

//         {/* Content Section - Now overlaid on the image */}
//         <div className='relative z-10 h-full p-3 sm:p-4 flex flex-col justify-end bg-gradient-to-t from-black/60 via-black/20 to-transparent'>
//           {/* Company Info */}
//           <div className='flex items-center mb-1 sm:mb-2'>
//             {company.logo && (
//               <div className='w-5 h-5 sm:w-6 sm:h-6 rounded-full overflow-hidden mr-2 bg-white shadow-sm'>
//                 <OptimizedImage
//                   src={company.logo}
//                   alt={`${company.name} logo`}
//                   width={20}
//                   height={20}
//                   className='object-cover'
//                   lazy={true}
//                 />
//               </div>
//             )}
//             <span className='text-xs text-white/90 font-semibold backdrop-blur-sm bg-white/10 px-2 py-1 rounded-full'>
//               {company.name}
//             </span>
//           </div>

//           {/* Title */}
//           <h3 className='font-bold text-white mb-1 line-clamp-2 group-hover:text-blue-200 transition-colors text-sm sm:text-base drop-shadow-lg'>
//             {title}
//           </h3>

//           {/* Description */}
//           <p className='text-xs sm:text-sm text-white/90 mb-2 sm:mb-3 line-clamp-2 drop-shadow-sm'>
//             {description}
//           </p>

//           {/* CTA Button */}
//           <div className='flex items-center justify-between'>
//             <button
//               onClick={e => {
//                 e.stopPropagation();
//                 handleClick();
//               }}
//               className='inline-flex items-center px-3 sm:px-4 py-1.5 sm:py-2 bg-white/90 hover:bg-white text-gray-900 text-xs sm:text-sm font-semibold rounded-lg transition-colors shadow-lg backdrop-blur-sm'
//               aria-label={ctaText}
//             >
//               {ctaText}
//               <ExternalLink className='w-3 h-3 ml-1' />
//             </button>

//             {type === 'horizontal' && (
//               <div className='text-xs text-white/70 backdrop-blur-sm bg-black/20 px-2 py-1 rounded-full'>
//                 {t('adBanner.sponsored')}
//               </div>
//             )}
//           </div>
//         </div>

//         {/* Hover Effect */}
//         <div className='absolute inset-0 bg-gradient-to-r from-blue-600/10 to-indigo-600/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-5' />
//       </article>
//     </ErrorBoundary>
//   );
// };

// export default React.memo(AdBanner);

// export function AdBannerSkeleton({
//   type,
//   className = '',
// }: {
//     type: 'horizontal' | 'vertical' | 'square' | 'wide';
//   className?: string;
// }) {
//   const getLayoutClasses = () => {
//     switch (type) {
//       case 'horizontal':
//         return 'min-h-32 sm:min-h-40';
//       case 'vertical':
//         return 'h-48 sm:h-64';
//       case 'square':
//         return 'aspect-square';
//       case 'wide':
//         return 'h-32 sm:h-full w-full';
//       default:
//         return 'min-h-32 sm:min-h-40';
//     }
//   };

//   return (
//     <div
//       className={`bg-gray-100 dark:bg-gray-800 rounded-2xl animate-pulse relative ${getLayoutClasses()} ${className}`}
//     >
//       {/* Background skeleton */}
//       <div className='absolute inset-0 bg-gray-200 dark:bg-gray-700 rounded-2xl' />

//       {/* Content skeleton overlaid */}
//       <div className='relative z-10 h-full p-4 flex flex-col justify-end bg-gradient-to-t from-black/20 to-transparent'>
//         <div className='space-y-3'>
//           <div className='h-3 bg-white/30 rounded w-1/4' />
//           <div className='h-4 bg-white/30 rounded w-3/4' />
//           <div className='h-3 bg-white/30 rounded w-full' />
//           <div className='h-8 bg-white/30 rounded w-1/3' />
//         </div>
//       </div>
//     </div>
//   );
// }

'use client';

import { ExternalLink, X } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ErrorBoundary from '../../../performance/ErrorBoundary';
import OptimizedImage from '../../../performance/OptimizedImage';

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
}: AdBannerProps) => {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(true);
  const [imageError, setImageError] = useState(false);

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

  // Memoize layout classes - more flexible heights
  const layoutClasses = useMemo(() => {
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
        className={`group relative bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl overflow-hidden border-2 border-blue-200 dark:border-blue-800 hover:border-blue-300 dark:hover:border-blue-700 transition-all duration-300 cursor-pointer ${className}`}
        onClick={handleClick}
        role='banner'
        aria-label={`Advertisement: ${title}`}
      >
        {/* Background Image */}
        {imageUrl && !imageError ? (
          <div className='relative'>
            <OptimizedImage
              src={imageUrl}
              alt={title}
              width={1240}
              height={450}
              sizes='(max-width: 768px) 100vw, 800px'
              className='w-full h-auto group-hover:scale-105 transition-transform duration-300 !opacity-100'
              onError={() => {
                console.error(
                  'AdBanner OptimizedImage failed to load:',
                  imageUrl
                );
                setImageError(true);
              }}
              onLoad={() => {
                // console.log('AdBanner OptimizedImage loaded successfully:', imageUrl);
              }}
              lazy={false}
              priority={true}
            />
            {/* Light overlay for better text readability */}
            <div className='absolute inset-0 bg-black/10 group-hover:bg-black/5 transition-colors duration-300' />
          </div>
        ) : (
          // Fallback when no image or image error
          <div
            className={`bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 ${layoutClasses}`}
          />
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
                <OptimizedImage
                  src={company.logo}
                  alt={`${company.name} logo`}
                  width={20}
                  height={20}
                  className='object-cover'
                  lazy={true}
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
        return 'min-h-32 sm:min-h-40';
      case 'vertical':
        return 'h-48 sm:h-64';
      case 'square':
        return 'aspect-square';
      case 'wide':
        return 'h-32 sm:h-56';
      default:
        return 'min-h-32 sm:min-h-40';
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
