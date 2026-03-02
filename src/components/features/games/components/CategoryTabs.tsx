'use client';

import { GameCategory } from '@/types';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface CategoryTabsProps {
  categories: GameCategory[];
  selectedCategory: string;
  onCategoryChange: (categoryId: string) => void;
  gamesCounts: Record<string, number>;
}

// Memoized category item component for better performance
const CategoryItem = memo(
  ({
    category,
    isSelected,
    count,
    onCategoryChange,
    t,
  }: {
    category: GameCategory;
    isSelected: boolean;
    count: number;
    onCategoryChange: (categoryId: string) => void;
    t: (key: string) => string;
  }) => (
    <button
      key={category.id}
      onClick={() => onCategoryChange(category.id)}
      className={`flex-shrink-0 group relative rounded-xl transition-all duration-300 ease-out min-w-[100px] px-1 ${
        isSelected
          ? 'bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-md shadow-orange-500/25'
          : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:shadow-sm border border-gray-200 dark:border-gray-700'
      }`}
      role='tab'
      aria-selected={isSelected}
    >
      <div className='text-center space-y-2'>
        <div className='flex flex-col items-center gap-2'>
          <h3 className='font-medium text-xs line-clamp-1'>{category.name}</h3>
          <div
            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
              isSelected
                ? 'bg-white/20 text-white/90'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
            }`}
          >
            {count} {count === 1 ? t('categories.game') : t('categories.games')}
          </div>
        </div>
      </div>
    </button>
  )
);

CategoryItem.displayName = 'CategoryItem';

export const CategoryTabs = memo(function CategoryTabs({
  categories,
  selectedCategory,
  onCategoryChange,
  gamesCounts,
}: CategoryTabsProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeftButton, setShowLeftButton] = useState(false);
  const [showRightButton, setShowRightButton] = useState(true);
  const [isScrollable, setIsScrollable] = useState(false);

  // Enhanced scroll position check with better detection
  const checkScrollButtons = useCallback(() => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      const canScroll = scrollWidth > clientWidth;

      // Update scrollable state
      setIsScrollable(canScroll);

      if (canScroll) {
        const newShowLeft = scrollLeft > 10;
        const newShowRight = scrollLeft < scrollWidth - clientWidth - 10;

        // Only update state if values changed to prevent unnecessary re-renders
        setShowLeftButton(prev => (prev !== newShowLeft ? newShowLeft : prev));
        setShowRightButton(prev =>
          prev !== newShowRight ? newShowRight : prev
        );
      } else {
        // If not scrollable, hide both buttons
        setShowLeftButton(false);
        setShowRightButton(false);
      }
    }
  }, []);

  // Throttled scroll handler for better performance
  const throttledScrollHandler = useCallback(() => {
    let timeoutId: NodeJS.Timeout;
    return () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(checkScrollButtons, 16); // ~60fps
    };
  }, [checkScrollButtons]);

  useEffect(() => {
    const scrollContainer = scrollRef.current;
    if (scrollContainer) {
      const handler = throttledScrollHandler();
      scrollContainer.addEventListener('scroll', handler, { passive: true });

      // Initial check
      checkScrollButtons();

      // Check again after a short delay to ensure DOM is fully rendered
      const timeoutId = setTimeout(checkScrollButtons, 100);

      // Resize observer to detect container size changes
      const resizeObserver = new ResizeObserver(() => {
        setTimeout(checkScrollButtons, 50);
      });

      resizeObserver.observe(scrollContainer);

      return () => {
        scrollContainer.removeEventListener('scroll', handler);
        clearTimeout(timeoutId);
        resizeObserver.disconnect();
      };
    }
  }, [throttledScrollHandler, checkScrollButtons]);

  const scrollTabs = useCallback((direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 200;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  }, []);

  return (
    <>
      {/* Mobile Version - Clean and Responsive */}
      <section
        className='block sm:hidden mb-8'
        aria-labelledby='mobile-categories-heading'
      >
        <div className='mb-4 px-4'>
          <h2
            id='mobile-categories-heading'
            className='text-xl font-bold text-gray-900 dark:text-white mb-1'
          >
            {t('categories.exploreCategories')}
          </h2>
          <p className='text-gray-600 dark:text-gray-400 text-sm'>
            {t('categories.findPerfectGame')}
          </p>
        </div>

        <div className='relative'>
          {/* Mobile Navigation Buttons - Only show when scrollable */}
          {isScrollable && showLeftButton && (
            <button
              onClick={() => scrollTabs('left')}
              className='absolute left-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white dark:bg-gray-800 shadow-xl rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 border border-gray-200 dark:border-gray-700'
              aria-label={t('categories.scrollLeft')}
            >
              <ChevronLeft className='w-5 h-5 text-gray-600 dark:text-gray-300' />
            </button>
          )}

          {isScrollable && showRightButton && (
            <button
              onClick={() => scrollTabs('right')}
              className='absolute right-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white dark:bg-gray-800 shadow-xl rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 border border-gray-200 dark:border-gray-700'
              aria-label={t('categories.scrollRight')}
            >
              <ChevronRight className='w-5 h-5 text-gray-600 dark:text-gray-300' />
            </button>
          )}

          {/* Mobile Categories Scroll Container */}
          <div
            ref={scrollRef}
            className='flex overflow-x-auto scrollbar-hide space-x-3 px-10 py-3'
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            role='tablist'
            aria-label={t('categories.gameCategories')}
          >
            {categories.map(category => {
              const isSelected = selectedCategory === category.id;
              const count = gamesCounts[category.id] || 0;

              return (
                <CategoryItem
                  key={category.id}
                  category={category}
                  isSelected={isSelected}
                  count={count}
                  onCategoryChange={onCategoryChange}
                  t={t}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Desktop Version - Clean & Performant */}
      <section
        className='hidden sm:block relative mb-10'
        aria-labelledby='desktop-categories-heading'
      >
        {/* Clean Header */}
        <div className='text-center mb-8'>
          <h2
            id='desktop-categories-heading'
            className='text-2xl font-bold text-gray-900 dark:text-white mb-2'
          >
            {t('categories.exploreCategories')}
          </h2>
          <p className='text-gray-600 dark:text-gray-400 text-sm'>
            {t('categories.findPerfectGame')}
          </p>
        </div>

        {/* Enhanced Scroll Buttons - Only show when scrollable */}
        {isScrollable && showLeftButton && (
          <button
            onClick={() => scrollTabs('left')}
            className='absolute left-2 top-1/2 -translate-y-1/2 z-20 w-12 h-12 bg-white dark:bg-gray-800 shadow-xl rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 border border-gray-200 dark:border-gray-700 hover:shadow-2xl hover:border-orange-300 dark:hover:border-orange-600'
            aria-label={t('categories.scrollLeft')}
          >
            <ChevronLeft className='w-6 h-6 text-gray-600 dark:text-gray-300 hover:text-orange-500 transition-colors' />
          </button>
        )}

        {isScrollable && showRightButton && (
          <button
            onClick={() => scrollTabs('right')}
            className='absolute right-2 top-1/2 -translate-y-1/2 z-20 w-12 h-12 bg-white dark:bg-gray-800 shadow-xl rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 border border-gray-200 dark:border-gray-700 hover:shadow-2xl hover:border-orange-300 dark:hover:border-orange-600'
            aria-label={t('categories.scrollRight')}
          >
            <ChevronRight className='w-6 h-6 text-gray-600 dark:text-gray-300 hover:text-orange-500 transition-colors' />
          </button>
        )}

        {/* Categories Grid with Scroll Indicators */}
        <div className='relative'>
          {/* Left fade indicator */}
          {isScrollable && showLeftButton && (
            <div className='absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white dark:from-gray-900 to-transparent z-10 pointer-events-none' />
          )}

          {/* Right fade indicator */}
          {isScrollable && showRightButton && (
            <div className='absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white dark:from-gray-900 to-transparent z-10 pointer-events-none' />
          )}

          <div
            ref={scrollRef}
            className='flex overflow-x-auto scrollbar-hide space-x-4 px-12 py-4'
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            role='tablist'
            aria-label={t('categories.gameCategories')}
          >
            {categories.map(category => {
              const isSelected = selectedCategory === category.id;
              const count = gamesCounts[category.id] || 0;

              return (
                <button
                  key={category.id}
                  onClick={() => onCategoryChange(category.id)}
                  className={`flex-shrink-0 group relative rounded-2xl transition-all duration-300 ease-out min-w-[140px] max-w-[160px] h-[120px] ${
                    isSelected
                      ? 'bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-lg shadow-orange-500/25 transform scale-105 ring-2 ring-orange-300/50'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:shadow-md hover:shadow-orange-500/10 hover:scale-102 border border-gray-200 dark:border-gray-700 hover:border-orange-300/50'
                  }`}
                  role='tab'
                  aria-selected={isSelected}
                  aria-controls={`category-${category.id}-panel`}
                >
                  <div className='relative p-4 text-center h-full flex flex-col justify-center'>
                    {/* Category Name */}
                    <div className='flex-1 flex flex-col justify-center'>
                      <h3
                        className={`font-bold text-base mb-3 line-clamp-2 transition-colors duration-300 ${
                          isSelected
                            ? 'text-white'
                            : 'text-gray-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400'
                        }`}
                      >
                        {category.name}
                      </h3>

                      {/* Games Count */}
                      <div
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 ${
                          isSelected
                            ? 'bg-white/20 text-white/95'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 group-hover:bg-orange-50 group-hover:text-orange-700 dark:group-hover:bg-orange-900/30 dark:group-hover:text-orange-300'
                        }`}
                      >
                        <span className='w-1.5 h-1.5 rounded-full bg-current opacity-60' />
                        {count}{' '}
                        {count === 1
                          ? t('categories.game')
                          : t('categories.games')}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Simple Category Description */}
        {selectedCategory !== 'all' && (
          <div className='mt-6 text-center'>
            <div className='bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700 max-w-2xl mx-auto'>
              <p className='text-gray-600 dark:text-gray-400 text-sm'>
                {categories.find(c => c.id === selectedCategory)?.description}
              </p>
            </div>
          </div>
        )}
      </section>
    </>
  );
});
