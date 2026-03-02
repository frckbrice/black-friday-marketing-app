'use client';

import { Grid3X3, List, Search } from 'lucide-react';
import { memo, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

interface ShopFiltersProps {
  categories: string[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
}

// Memoized search input to prevent unnecessary re-renders
const SearchInput = memo(
  ({
    searchTerm,
    onSearchChange,
  }: {
    searchTerm: string;
    onSearchChange: (term: string) => void;
  }) => {
    const { t } = useTranslation();

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        onSearchChange(e.target.value);
      },
      [onSearchChange]
    );

    return (
      <div className='flex-1 relative'>
        <Search className='absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 transition-colors' />
        <input
          type='text'
          value={searchTerm}
          onChange={handleInputChange}
          placeholder={t('shops.searchPlaceholder')}
          className='w-full pl-12 pr-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all duration-200 text-sm'
        />
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';

// Memoized category button
const CategoryButton = memo(
  ({
    category,
    isSelected,
    onClick,
  }: {
    category: string;
    isSelected: boolean;
    onClick: () => void;
  }) => (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
        isSelected
          ? 'bg-orange-500 text-white'
          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
      }`}
    >
      {category}
    </button>
  )
);

CategoryButton.displayName = 'CategoryButton';

// Memoized view mode toggle button
const ViewModeButton = memo(
  ({
    mode,
    isActive,
    onClick,
    icon: Icon,
  }: {
    mode: 'grid' | 'list';
    isActive: boolean;
    onClick: () => void;
    icon: React.ComponentType<{ className?: string }>;
  }) => (
    <button
      onClick={onClick}
      className={`p-2 rounded-lg transition-all duration-200 ${
        isActive
          ? 'bg-white dark:bg-gray-600 text-orange-500 shadow-sm'
          : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
      }`}
      aria-label={`Switch to ${mode} view`}
    >
      <Icon className='w-5 h-5' />
    </button>
  )
);

ViewModeButton.displayName = 'ViewModeButton';

export const ShopFilters = memo<ShopFiltersProps>(
  ({
    categories,
    selectedCategory,
    onCategoryChange,
    searchTerm,
    onSearchChange,
    viewMode,
    onViewModeChange,
  }) => {
    const { t } = useTranslation();

    // Memoized category change handler
    const handleCategoryChange = useCallback(
      (category: string) => {
        onCategoryChange(category);
      },
      [onCategoryChange]
    );

    // Memoized view mode change handler
    const handleViewModeChange = useCallback(
      (mode: 'grid' | 'list') => {
        onViewModeChange(mode);
      },
      [onViewModeChange]
    );

    // Memoized all categories button
    const allCategoriesButton = useMemo(
      () => (
        <CategoryButton
          category={t('shops.allCategories')}
          isSelected={selectedCategory === 'all'}
          onClick={() => handleCategoryChange('all')}
        />
      ),
      [selectedCategory, handleCategoryChange, t]
    );

    // Memoized category buttons
    const categoryButtons = useMemo(
      () =>
        categories.map(category => (
          <CategoryButton
            key={category}
            category={category}
            isSelected={selectedCategory === category}
            onClick={() => handleCategoryChange(category)}
          />
        )),
      [categories, selectedCategory, handleCategoryChange]
    );

    return (
      <div className='bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-200 dark:border-gray-700 p-4 sm:p-6 mb-8'>
        {/* Search and View Mode */}
        <div className='flex gap-3 items-center mb-4'>
          {/* Search */}
          <div className='flex-1'>
            <SearchInput
              searchTerm={searchTerm}
              onSearchChange={onSearchChange}
            />
          </div>

          {/* View Mode Toggle - Hidden on mobile */}
          <div className='hidden md:flex bg-gray-100 dark:bg-gray-700 rounded-xl p-1'>
            <ViewModeButton
              mode='grid'
              isActive={viewMode === 'grid'}
              onClick={() => handleViewModeChange('grid')}
              icon={Grid3X3}
            />
            <ViewModeButton
              mode='list'
              isActive={viewMode === 'list'}
              onClick={() => handleViewModeChange('list')}
              icon={List}
            />
          </div>
        </div>

        {/* Category Filter - Horizontal Scroll on Mobile */}
        <div className='relative'>
          <div className='overflow-x-auto scrollbar-hide -mx-2 px-2'>
            <div className='flex gap-2 min-w-max pb-1'>
              {allCategoriesButton}
              {categoryButtons}
            </div>
          </div>
        </div>
      </div>
    );
  }
);

ShopFilters.displayName = 'ShopFilters';
