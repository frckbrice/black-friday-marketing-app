'use client';

import { cn } from '@/lib/utils';
import { logger } from '@/lib/utils/logger';
import Image, { ImageProps } from 'next/image';
import React, { useCallback, useRef, useState } from 'react';

interface EnhancedImageZoomProps
  extends Omit<ImageProps, 'onLoad' | 'onError'> {
  onLoad?: () => void;
  onError?: () => void;
  children?: React.ReactNode;
  className?: string;
}

const EnhancedImageZoom: React.FC<EnhancedImageZoomProps> = ({
  src,
  alt,
  fill = false,
  width,
  height,
  sizes,
  priority = false,
  quality = 75,
  onLoad,
  onError,
  children,
  className,
}) => {
  const [isHovering, setIsHovering] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // Mouse event handlers
  const handleMouseEnter = useCallback(() => {
    setIsHovering(true);
    logger.debug('🖱️ EnhancedImageZoom - Mouse entered');
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsHovering(false);
    logger.debug('🖱️ EnhancedImageZoom - Mouse left');
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn('relative overflow-hidden group select-none', className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        backgroundColor: 'transparent',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        MozUserSelect: 'none',
        msUserSelect: 'none',
      }}
    >
      {/* Image Container with Hover Zoom */}
      <div
        className='relative w-full h-full overflow-hidden'
        style={{
          backgroundColor: 'transparent',
          width: '100%',
          height: '100%',
        }}
      >
        <Image
          ref={imageRef}
          src={src}
          alt={alt}
          fill={fill}
          width={!fill ? width || 400 : undefined}
          height={!fill ? height || 400 : undefined}
          sizes={sizes}
          priority={priority}
          quality={quality}
          onLoad={() => {
            logger.debug(
              '✅ EnhancedImageZoom - Image loaded successfully:',
              src
            );
            onLoad?.();
          }}
          onError={error => {
            logger.error(
              '❌ EnhancedImageZoom - Image failed to load:',
              src,
              error
            );
            onError?.();
          }}
          className={cn(
            'w-full h-full transition-transform duration-300 ease-out',
            isHovering ? 'scale-110' : 'scale-100'
          )}
          style={{
            objectFit: 'cover',
            objectPosition: 'center',
            backgroundColor: 'transparent',
            width: '100%',
            height: '100%',
            display: 'block',
          }}
          draggable={false}
        />
      </div>

      {/* Children overlay (for buttons, badges, etc.) */}
      {children && (
        <div className='absolute inset-0 pointer-events-none'>
          <div className='pointer-events-auto'>{children}</div>
        </div>
      )}

      {/* Subtle hover effect overlay */}
      <div
        className={cn(
          'absolute inset-0 bg-black/0 transition-all duration-300 pointer-events-none',
          isHovering ? 'bg-black/5' : 'bg-black/0'
        )}
      />
    </div>
  );
};

export default EnhancedImageZoom;
