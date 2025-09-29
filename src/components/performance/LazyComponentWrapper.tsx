'use client';

import { Suspense, lazy, useEffect, useRef } from 'react';
import { useIntersectionObserver } from './IntersectionObserver';

interface LazyComponentWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  threshold?: number;
  rootMargin?: string;
  minHeight?: number;
  className?: string;
}

const LoadingSkeleton = ({ minHeight = 200 }: { minHeight?: number }) => (
  <div
    className='animate-pulse bg-gray-200 dark:bg-gray-700 rounded-lg'
    style={{ minHeight }}
  >
    <div className='p-4 space-y-3'>
      <div className='h-4 bg-gray-300 dark:bg-gray-600 rounded w-3/4'></div>
      <div className='h-4 bg-gray-300 dark:bg-gray-600 rounded w-1/2'></div>
      <div className='h-4 bg-gray-300 dark:bg-gray-600 rounded w-5/6'></div>
    </div>
  </div>
);

export function LazyComponentWrapper({
  children,
  fallback,
  threshold = 0.1,
  rootMargin = '100px',
  minHeight = 200,
  className = '',
}: LazyComponentWrapperProps) {
  const hasRendered = useRef(false);

  const { ref, isIntersecting } = useIntersectionObserver({
    threshold,
    rootMargin,
    freezeOnceVisible: true,
  });

  const shouldRender = isIntersecting || hasRendered.current;

  useEffect(() => {
    if (isIntersecting) {
      hasRendered.current = true;
    }
  }, [isIntersecting]);

  if (!shouldRender) {
    return (
      <div ref={ref} className={className} style={{ minHeight }}>
        {fallback || <LoadingSkeleton minHeight={minHeight} />}
      </div>
    );
  }

  return (
    <div ref={ref} className={className}>
      <Suspense
        fallback={fallback || <LoadingSkeleton minHeight={minHeight} />}
      >
        {children}
      </Suspense>
    </div>
  );
}

// Higher-order component for creating lazy components
export function withLazyLoading<P extends object>(
  Component: React.ComponentType<P>,
  wrapperProps?: Partial<LazyComponentWrapperProps>
) {
  const LazyComponent = lazy(() => Promise.resolve({ default: Component }));

  return function LazyWrappedComponent(props: P) {
    return (
      <LazyComponentWrapper {...wrapperProps}>
        <LazyComponent {...props} />
      </LazyComponentWrapper>
    );
  };
}

export default LazyComponentWrapper;
