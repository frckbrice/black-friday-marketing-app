'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useIntersectionObserver } from './IntersectionObserver';
import { logger } from '@/lib/utils/logger';

interface OptimizedImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  className?: string;
  sizes?: string;
  priority?: boolean;
  quality?: number;
  placeholder?: 'blur' | 'empty';
  blurDataURL?: string;
  onLoad?: () => void;
  onError?: (error: Event) => void;
  fallbackSrc?: string;
  lazy?: boolean;
  unoptimized?: boolean;
}

const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  width,
  height,
  fill = false,
  className = '',
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  priority = false,
  quality = 60, // Reduced for mobile optimization
  placeholder = 'empty',
  blurDataURL,
  onLoad,
  onError,
  fallbackSrc = '/icons/lottery_logo.jpeg',
  lazy = true,
  unoptimized = false,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [imageSrc, setImageSrc] = useState(src);
  const [forceRender, setForceRender] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  const { ref: intersectionRef, isIntersecting } = useIntersectionObserver({
    threshold: 0.1,
    rootMargin: '50px', // Reduced for memory optimization
    freezeOnceVisible: true,
    initialIsIntersecting: priority, // Load immediately if priority
  }) as { ref: React.RefObject<HTMLDivElement>; isIntersecting: boolean };

  const handleLoad = useCallback(() => {
    setIsLoaded(true);
    onLoad?.();
  }, [onLoad]);

  const handleError = useCallback(
    (error: any) => {
      setHasError(true);
      if (imageSrc !== fallbackSrc) {
        setImageSrc(fallbackSrc);
        setHasError(false); // Reset error state for fallback
      }
      onError?.(error);
    },
    [imageSrc, fallbackSrc, onError]
  );

  // Generate blur data URL if not provided
  const getBlurDataURL = () => {
    if (blurDataURL) return blurDataURL;

    // Create a simple base64 blur placeholder
    return 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx4f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8A0XqoC4HYuxlVmN5cWAjIWC+lsn1pQJgFhJ3r4IvG7YUE8vvn6WBJGCV9MCHdyDzgHnv1rUZQV+XhO4VbZsGXZJJIHGYvS8vGTnvPW9SPJyxNE8YzKjHmHf8AFOiDcH+KVt3oEPBfM9OQhFdAOqAqzOhJ7R+w+VZPyGsW9P6fKzA=';
  };

  // Don't render the image until it's in view (unless priority or lazy is disabled)
  // Priority images should ALWAYS render immediately
  const shouldRender = priority || !lazy || isIntersecting || forceRender;

  // Add a timeout fallback for intersection observer
  useEffect(() => {
    if (lazy && !priority && !isIntersecting && !forceRender) {
      const timeout = setTimeout(() => {
        setForceRender(true);
      }, 1000); // Increased to reduce memory pressure
      return () => clearTimeout(timeout);
    }
  }, [lazy, priority, isIntersecting, forceRender]);

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      // Reset states to prevent memory leaks
      setIsLoaded(false);
      setHasError(false);
      setForceRender(false);
    };
  }, []);

  // Force immediate render for priority images
  useEffect(() => {
    if (priority && !isIntersecting && !forceRender) {
      // // logger.log('OptimizedImage: Priority image - forcing immediate render');
      setForceRender(true);
    }
  }, [priority, isIntersecting, forceRender]);

  if (!shouldRender) {
    // // logger.log('OptimizedImage: Not rendering - showing skeleton');
    return (
      <div
        ref={intersectionRef}
        className={`bg-gray-200 dark:bg-gray-700 animate-pulse ${className}`}
        style={fill ? undefined : { width, height }}
      />
    );
  }

  return (
    <div
      ref={intersectionRef}
      className={`relative overflow-hidden ${className}`}
      style={fill ? undefined : { width, height }}
    >
      {/* Loading skeleton */}
      {!isLoaded && !hasError && (
        <div
          className='absolute inset-0 bg-gray-200 dark:bg-gray-700 animate-pulse'
          style={{ zIndex: 1 }}
        />
      )}

      {/* Error fallback */}
      {hasError && imageSrc === fallbackSrc && (
        <div className='absolute inset-0 bg-gray-100 dark:bg-gray-800 flex items-center justify-center'>
          <div className='text-2xl opacity-50'>🖼️</div>
        </div>
      )}

      {/* Optimized Next.js Image */}
      {!hasError && (
        <Image
          ref={imageRef}
          src={imageSrc}
          alt={alt}
          width={width}
          height={height}
          fill={fill}
          sizes={sizes}
          priority={priority}
          quality={quality}
          placeholder={placeholder}
          blurDataURL={placeholder === 'blur' ? getBlurDataURL() : undefined}
          unoptimized={unoptimized}
          className={`${className} ${
            className?.includes('!opacity')
              ? ''
              : `transition-opacity duration-300 ${
                  isLoaded
                    ? 'opacity-100'
                    : priority
                      ? 'opacity-100'
                      : 'opacity-0'
                }`
          }`}
          style={{ zIndex: 2 }}
          onLoad={() => {
            // // logger.log('OptimizedImage: Next.js Image loaded successfully:', imageSrc);
            handleLoad();
          }}
          onError={error => {
            logger.error(
              'OptimizedImage: Next.js Image failed to load:',
              imageSrc,
              error
            );
            handleError(error);
          }}
          // Performance optimizations
          decoding='async'
          loading={priority ? 'eager' : 'lazy'}
        />
      )}
    </div>
  );
};

export default OptimizedImage;
