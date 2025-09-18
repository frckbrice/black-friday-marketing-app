'use client';

import { cn } from '@/lib/utils';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';

interface EnhancedImageZoomProps {
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
  sizes?: string;
  priority?: boolean;
  quality?: number;
  onLoad?: () => void;
  children?: React.ReactNode;
}

export const EnhancedImageZoom = ({
  src,
  alt,
  className,
  fill = true,
  sizes,
  priority = false,
  quality = 80,
  onLoad,
  children,
}: EnhancedImageZoomProps) => {
  const [isZooming, setIsZooming] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [zoomLevel, setZoomLevel] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const handleMouseEnter = useCallback(() => {
    setIsZooming(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsZooming(false);
    setZoomLevel(1);
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!containerRef.current || !isZooming) return;

      const rect = containerRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      setMousePosition({ x, y });

      // Calculate zoom level based on mouse position
      // Center = max zoom, edges = min zoom
      const centerX = 50;
      const centerY = 50;
      const distanceFromCenter = Math.sqrt(
        Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2)
      );
      const maxDistance = Math.sqrt(Math.pow(50, 2) + Math.pow(50, 2));
      const normalizedDistance = Math.min(distanceFromCenter / maxDistance, 1);

      // Zoom level: 1.5x at center, 1.1x at edges
      const newZoomLevel = 1.1 + 0.4 * (1 - normalizedDistance);
      setZoomLevel(newZoomLevel);
    },
    [isZooming]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      handleMouseEnter();
    },
    [handleMouseEnter]
  );

  const handleMouseUp = useCallback(() => {
    handleMouseLeave();
  }, [handleMouseLeave]);

  // Reset zoom when not hovering
  useEffect(() => {
    if (!isZooming) {
      setZoomLevel(1);
    }
  }, [isZooming]);

  return (
    <div
      ref={containerRef}
      className={cn('relative overflow-hidden cursor-zoom-in group', className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      style={{
        // Prevent background from showing during zoom
        backgroundColor: 'transparent',
      }}
    >
      {/* Main Image */}
      <div
        className='relative w-full h-full'
        style={{
          transform: isZooming
            ? `scale(${zoomLevel}) translate(${(mousePosition.x - 50) * 0.1}%, ${(mousePosition.y - 50) * 0.1}%)`
            : 'scale(1)',
          transformOrigin: `${mousePosition.x}% ${mousePosition.y}%`,
          transition: isZooming ? 'none' : 'transform 0.3s ease-out',
        }}
      >
        <Image
          ref={imageRef}
          src={src}
          alt={alt}
          fill={fill}
          sizes={sizes}
          priority={priority}
          quality={quality}
          onLoad={onLoad}
          className={cn(
            'object-cover w-full h-full',
            // Ensure image covers the entire container to prevent background showing
            'min-w-full min-h-full',
            // Smooth transitions
            'transition-transform duration-300 ease-out'
          )}
          style={{
            // Ensure the image always covers the container
            objectFit: 'cover',
            objectPosition: 'center',
          }}
        />
      </div>

      {/* Zoom Overlay - Shows zoom level indicator */}
      {isZooming && (
        <div className='absolute inset-0 pointer-events-none'>
          <div className='absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm'>
            {Math.round(zoomLevel * 100)}%
          </div>
        </div>
      )}

      {/* Children overlay (for buttons, badges, etc.) */}
      {children && (
        <div className='absolute inset-0 pointer-events-none'>
          <div className='pointer-events-auto'>{children}</div>
        </div>
      )}

      {/* Hover effect overlay */}
      <div
        className={cn(
          'absolute inset-0 bg-black/0 transition-all duration-300',
          isZooming ? 'bg-black/10' : 'group-hover:bg-black/20'
        )}
      />
    </div>
  );
};

export default EnhancedImageZoom;
