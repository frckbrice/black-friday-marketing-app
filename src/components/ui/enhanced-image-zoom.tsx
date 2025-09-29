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
  // Debug: Log component props on render
  console.log('🔄 EnhancedImageZoom render - src:', src, 'alt:', alt, 'fill:', fill);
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

  const handleResetZoom = useCallback(() => {
    setIsZoomed(false);
    setZoomLevel(MIN_ZOOM);
    setPanPosition({ x: 0, y: 0 });
    setLastPanPosition({ x: 0, y: 0 });
  }, []);

  const handleZoomIn = useCallback(() => {
    setZoomLevel(prev => Math.min(prev + 0.25, MAX_ZOOM));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoomLevel(prev => Math.max(prev - 0.25, MIN_ZOOM));
  }, []);

  // Reset zoom when component unmounts or src changes
  useEffect(() => {
    // console.log('EnhancedImageZoom - src changed:', src);
    setZoomLevel(MIN_ZOOM);
    setIsZoomed(false);
    setPanPosition({ x: 0, y: 0 });
    setLastPanPosition({ x: 0, y: 0 });
  }, [src]);

  // Keyboard support for zoom modal
  useEffect(() => {
    if (!isZoomed) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape':
          handleResetZoom();
          break;
        case '+':
        case '=':
          e.preventDefault();
          handleZoomIn();
          break;
        case '-':
          e.preventDefault();
          handleZoomOut();
          break;
        case '0':
          e.preventDefault();
          handleResetZoom();
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isZoomed, zoomLevel]);

  return (
    <>
      {/* Main Image Container */}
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
            width: '100%',
            height: '100%',
            position: 'relative',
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
              console.log('✅ EnhancedImageZoom - Image loaded successfully:', src);
              onLoad?.();
            }}
            onError={error => {
              console.error(
                '❌ EnhancedImageZoom - Image failed to load:',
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

        {/* Hover effect overlay */}
        <div
          className={cn(
            'absolute inset-0 bg-black/0 transition-all duration-300',
            isZoomed ? 'bg-black/5' : 'group-hover:bg-black/10'
          )}
        />
      </div>

      {/* Full Screen Zoom Modal */}
      {isZoomed && (
        <div className='fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center'>
          {/* Close Button */}
          <button
            onClick={handleResetZoom}
            className='absolute top-4 right-4 z-10 bg-white/10 hover:bg-white/20 text-white p-2 rounded-full transition-colors backdrop-blur-sm'
            aria-label='Close zoom'
          >
            <svg className='w-6 h-6' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
              <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M6 18L18 6M6 6l12 12' />
            </svg>
          </button>

          {/* Zoom Level Indicator */}
          <div className='absolute top-4 left-4 bg-white/10 text-white text-sm px-3 py-1.5 rounded-lg backdrop-blur-sm font-medium'>
            {Math.round(zoomLevel * 100)}%
          </div>

          {/* Instructions */}
          <div className='absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white/10 text-white text-xs px-4 py-2 rounded-lg backdrop-blur-sm text-center'>
            Scroll to zoom • Drag to pan • ESC to close • +/- to zoom
          </div>

          {/* Zoomed Image Container */}
          <div
            className='relative w-full h-full max-w-7xl max-h-[90vh] cursor-grab active:cursor-grabbing'
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onWheel={handleWheel}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{
              userSelect: 'none',
              WebkitUserSelect: 'none',
              MozUserSelect: 'none',
              msUserSelect: 'none',
            }}
          >
            <div
              className='relative w-full h-full'
              style={{
                transform: `scale(${zoomLevel}) translate(${panPosition.x}px, ${panPosition.y}px)`,
                transformOrigin: 'center center',
                transition: isDragging ? 'none' : 'transform 0.2s ease-out',
                overflow: 'hidden',
                width: '100%',
                height: '100%',
              }}
            >
              <Image
                src={src}
                alt={alt}
                fill
                sizes='100vw'
                quality={90}
                style={{
                  objectFit: 'contain',
                  objectPosition: 'center',
                  width: '100%',
                  height: '100%',
                  display: 'block',
                }}
                draggable={false}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default EnhancedImageZoom;
