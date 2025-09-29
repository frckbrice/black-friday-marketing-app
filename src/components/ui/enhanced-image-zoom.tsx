'use client';

import { cn } from '@/lib/utils';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';

interface EnhancedImageZoomProps {
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  quality?: number;
  onLoad?: () => void;
  onError?: () => void;
  children?: React.ReactNode;
}

export const EnhancedImageZoom = ({
  src,
  alt,
  className,
  fill = true,
  width,
  height,
  sizes,
  priority = false,
  quality = 75,
  onLoad,
  onError,
  children,
}: EnhancedImageZoomProps) => {
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [lastPanPosition, setLastPanPosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const MIN_ZOOM = 1;
  const MAX_ZOOM = 3;
  const ZOOM_STEP = 0.1;

  // console.log('EnhancedImageZoom - fill:', fill);
  // console.log('EnhancedImageZoom - src:', src);
  // Handle wheel zoom
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      e.preventDefault();

      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
      const newZoomLevel = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, zoomLevel + delta)
      );

      if (newZoomLevel !== zoomLevel) {
        setZoomLevel(newZoomLevel);
        setIsZoomed(newZoomLevel > MIN_ZOOM);

        // If zooming out to 1x, reset pan position
        if (newZoomLevel === MIN_ZOOM) {
          setPanPosition({ x: 0, y: 0 });
          setLastPanPosition({ x: 0, y: 0 });
        }
      }
    },
    [zoomLevel]
  );

  // Handle mouse enter/leave for automatic zoom
  const handleMouseEnter = useCallback(() => {
    setIsHovering(true);
    if (!isZoomed) {
      setZoomLevel(1.5);
      setIsZoomed(true);
    }
  }, [isZoomed]);

  const handleMouseLeave = useCallback(() => {
    setIsHovering(false);
    if (isZoomed) {
      setZoomLevel(1);
      setIsZoomed(false);
      setPanPosition({ x: 0, y: 0 });
      setLastPanPosition({ x: 0, y: 0 });
    }
  }, [isZoomed]);

  // Handle mouse drag for panning
  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isZoomed) return;

      e.preventDefault();
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      setLastPanPosition(panPosition);
    },
    [isZoomed, panPosition]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isDragging || !isZoomed || !containerRef.current) return;

      e.preventDefault();

      const deltaX = e.clientX - dragStart.x;
      const deltaY = e.clientY - dragStart.y;

      const newPanX = lastPanPosition.x + deltaX;
      const newPanY = lastPanPosition.y + deltaY;

      // Constrain panning to prevent image from going too far out of view
      const maxPanX = (containerRef.current.offsetWidth * (zoomLevel - 1)) / 2;
      const maxPanY = (containerRef.current.offsetHeight * (zoomLevel - 1)) / 2;

      setPanPosition({
        x: Math.max(-maxPanX, Math.min(maxPanX, newPanX)),
        y: Math.max(-maxPanY, Math.min(maxPanY, newPanY)),
      });
    },
    [isDragging, isZoomed, dragStart, lastPanPosition, zoomLevel]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Handle double-click to zoom
  const handleDoubleClick = useCallback(() => {
    if (isZoomed) {
      // Reset zoom
      setZoomLevel(MIN_ZOOM);
      setIsZoomed(false);
      setPanPosition({ x: 0, y: 0 });
      setLastPanPosition({ x: 0, y: 0 });
    } else {
      // Zoom to 2x
      setZoomLevel(2);
      setIsZoomed(true);
    }
  }, [isZoomed]);

  // Handle touch events for mobile
  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (e.touches.length !== 1) return;

      e.preventDefault();
      const touch = e.touches[0];

      // Auto-zoom on touch
      if (!isZoomed) {
        setZoomLevel(1.5);
        setIsZoomed(true);
        setIsHovering(true);
      }

      setIsDragging(true);
      setDragStart({ x: touch.clientX, y: touch.clientY });
      setLastPanPosition(panPosition);
    },
    [isZoomed, panPosition]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (
        !isDragging ||
        !isZoomed ||
        e.touches.length !== 1 ||
        !containerRef.current
      )
        return;

      e.preventDefault();

      const touch = e.touches[0];
      const deltaX = touch.clientX - dragStart.x;
      const deltaY = touch.clientY - dragStart.y;

      const newPanX = lastPanPosition.x + deltaX;
      const newPanY = lastPanPosition.y + deltaY;

      // Constrain panning
      const maxPanX = (containerRef.current.offsetWidth * (zoomLevel - 1)) / 2;
      const maxPanY = (containerRef.current.offsetHeight * (zoomLevel - 1)) / 2;

      setPanPosition({
        x: Math.max(-maxPanX, Math.min(maxPanX, newPanX)),
        y: Math.max(-maxPanY, Math.min(maxPanY, newPanY)),
      });
    },
    [isDragging, isZoomed, dragStart, lastPanPosition, zoomLevel]
  );

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
    // Keep zoomed state on mobile for better UX
  }, []);

  // Reset zoom when component unmounts or src changes
  useEffect(() => {
    // console.log('EnhancedImageZoom - src changed:', src);
    setZoomLevel(MIN_ZOOM);
    setIsZoomed(false);
    setPanPosition({ x: 0, y: 0 });
    setLastPanPosition({ x: 0, y: 0 });
  }, [src]);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative overflow-hidden group select-none',
        isZoomed ? 'cursor-grab' : 'cursor-zoom-in',
        isDragging && 'cursor-grabbing',
        className
      )}
      onWheel={handleWheel}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onDoubleClick={handleDoubleClick}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        backgroundColor: 'transparent',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        MozUserSelect: 'none',
        msUserSelect: 'none',
      }}
    >
      {/* Main Image Container */}
      <div
        className='relative w-full h-full'
        style={{
          transform: `scale(${zoomLevel}) translate(${panPosition.x}px, ${panPosition.y}px)`,
          transformOrigin: 'center center',
          transition: isDragging ? 'none' : 'transform 0.2s ease-out',
          backgroundColor: 'transparent',
          overflow: 'hidden',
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
            console.log('EnhancedImageZoom - Image loaded successfully:', src);
            onLoad?.();
          }}
          onError={error => {
            console.error(
              'EnhancedImageZoom - Image failed to load:',
              src,
              error
            );
            onError?.();
          }}
          className={cn(
            'w-full h-full',
            'transition-transform duration-200 ease-out'
          )}
          style={{
            objectFit: 'contain',
            objectPosition: 'center',
            backgroundColor: 'transparent',
          }}
          draggable={false}
        />
      </div>

      {/* Zoom Controls Overlay */}
      {isZoomed && (
        <div className='absolute inset-0 pointer-events-none'>
          {/* Zoom Level Indicator */}
          <div className='absolute top-3 right-3 bg-black/80 text-white text-sm px-3 py-1.5 rounded-lg backdrop-blur-sm font-medium'>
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
          isZoomed ? 'bg-black/5' : 'group-hover:bg-black/10'
        )}
      />
    </div>
  );
};

export default EnhancedImageZoom;
