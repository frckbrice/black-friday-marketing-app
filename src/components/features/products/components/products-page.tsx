'use client';

import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import {
  Filter,
  Loader2,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Product } from '@/types';
import { ProductCard } from '@/components/features/games/components/ProductCard';
import {
  useAllProducts,
  useFeaturedProducts,
} from '@/components/features/shops/api/queries';
import {
  useBuyNow,
  useFollowShop,
  useLikeProduct,
  usePlayGame,
  useShareProduct,
} from '@/components/features/shops/api/mutations';
import { useCategories } from '@/components/features/games/api/queries';

// Skeleton loading component
const ProductCardSkeleton = () => (
  <div className='animate-pulse'>
    <div className='bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden'>
      <div className='h-48 bg-gray-200 dark:bg-gray-700'></div>
      <div className='p-4 space-y-3'>
        <div className='h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4'></div>
        <div className='h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2'></div>
        <div className='flex items-center justify-between'>
          <div className='h-6 bg-gray-200 dark:bg-gray-700 rounded w-20'></div>
          <div className='h-8 bg-gray-200 dark:bg-gray-700 rounded w-24'></div>
        </div>
      </div>
    </div>
  </div>
);

interface ProductsPageProps {
  locale: string;
}

export function ProductsPage({ locale }: ProductsPageProps) {
  const { t } = useTranslation();
  const { user } = useAuth();

  // State management
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<
    'newest' | 'popular' | 'priceLow' | 'priceHigh' | 'rating'
  >('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  // Check if desktop on mount
  useEffect(() => {
    const checkDesktop = () => {
      setIsDesktop(window.innerWidth >= 640);
    };
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

  // Fetch products with pagination
  const {
    data: productsData,
    isLoading: productsLoading,
    error: productsError,
  } = useAllProducts({
    limit: 12,
    page: currentPage,
    category: selectedCategory,
    search: searchTerm,
    sortBy,
  });

  // Fetch featured products for empty state
  const { data: featuredProducts = [] } = useFeaturedProducts(4);

  // Fetch categories from database
  const {
    data: categoriesData = [],
    isLoading: categoriesLoading,
  } = useCategories();

  // Mutations
  const likeProductMutation = useLikeProduct();
  const followShopMutation = useFollowShop();
  const shareProductMutation = useShareProduct();
  const playGameMutation = usePlayGame();
  const buyNowMutation = useBuyNow();

  // Extract products from data
  const products = productsData?.data || [];
  const totalProducts = productsData?.total || 0;
  const hasMore = productsData?.hasMore || false;

  // Build categories list with "All" option
  const categories = useMemo(() => {
    const allCategories = [
      { id: 'all', name: t('shops.allCategories'), icon: '🎮' },
      ...categoriesData,
    ];
    return allCategories;
  }, [categoriesData, t]);

  // Sort options
  const sortOptions = useMemo(
    () => [
      { id: 'newest', name: t('marketplace.sortBy.newest') },
      { id: 'popular', name: t('marketplace.sortBy.popular') },
      { id: 'priceLow', name: t('marketplace.sortBy.priceLow') },
      { id: 'priceHigh', name: t('marketplace.sortBy.priceHigh') },
      { id: 'rating', name: t('marketplace.sortBy.rating') },
    ],
    [t]
  );

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, sortBy]);

  // Event handlers
  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
  }, []);

  const handleCategoryChange = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId);
  }, []);

  const handleSortChange = useCallback(
    (sortId: 'newest' | 'popular' | 'priceLow' | 'priceHigh' | 'rating') => {
      setSortBy(sortId);
    },
    []
  );

  const handleClearFilters = useCallback(() => {
    setSearchTerm('');
    setSelectedCategory('all');
    setSortBy('newest');
    setCurrentPage(1);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !productsLoading) {
      setCurrentPage((prev) => prev + 1);
    }
  }, [hasMore, productsLoading]);

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (searchTerm) count++;
    if (selectedCategory !== 'all') count++;
    if (sortBy !== 'newest') count++;
    return count;
  }, [searchTerm, selectedCategory, sortBy]);

  return (
    <div className='min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800'>
      {/* Header */}
      <DesktopHeader />

      {/* Mobile Navigation */}
      <MobileNavigation
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      {/* Main Content */}
      <div className='pt-20 pb-24 md:pb-8'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
          {/* Page Header */}
          <div className='mb-8'>
            <div className='flex items-center mb-4'>
              <div className='p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl text-white mr-4'>
                <ShoppingBag className='w-6 h-6' />
              </div>
              <div>
                <h1 className='text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white'>
                  {t('marketplace.allProducts')}
                </h1>
                <p className='text-gray-600 dark:text-gray-400 mt-1'>
                  {t('marketplace.browseProducts')}
                </p>
              </div>
            </div>

            {/* Search and Filter Bar */}
            <div className='flex flex-col sm:flex-row gap-4 mt-6'>
              {/* Search Input */}
              <div className='flex-1 relative'>
                <div className='absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none'>
                  <Search className='h-5 w-5 text-gray-400' />
                </div>
                <input
                  type='text'
                  value={searchTerm}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={t('marketplace.searchProducts')}
                  className='w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent shadow-sm'
                />
              </div>

              {/* Filter Button (Mobile) */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className='sm:hidden flex items-center justify-center gap-2 px-4 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors'
              >
                <Filter className='w-5 h-5' />
                <span>{t('marketplace.filterBy')}</span>
                {activeFiltersCount > 0 && (
                  <span className='ml-1 px-2 py-0.5 bg-green-500 text-white text-xs rounded-full'>
                    {activeFiltersCount}
                  </span>
                )}
              </button>

              {/* Sort Dropdown */}
              <div className='hidden sm:block'>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    handleSortChange(
                      e.target.value as
                        | 'newest'
                        | 'popular'
                        | 'priceLow'
                        | 'priceHigh'
                        | 'rating'
                    )
                  }
                  className='w-full sm:w-auto px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent shadow-sm'
                >
                  {sortOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filters Panel (Desktop & Mobile when toggled) */}
            {(showFilters || isDesktop) && (
              <div className='mt-4 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm'>
                <div className='flex items-center justify-between mb-4'>
                  <h3 className='text-lg font-semibold text-gray-900 dark:text-white'>
                    {t('marketplace.filterBy')}
                  </h3>
                  {activeFiltersCount > 0 && (
                    <button
                      onClick={handleClearFilters}
                      className='text-sm text-green-600 dark:text-green-400 hover:underline flex items-center gap-1'
                    >
                      <X className='w-4 h-4' />
                      {t('marketplace.clearFilters')}
                    </button>
                  )}
                </div>

                {/* Categories */}
                <div className='mb-4'>
                  <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                    {t('marketplace.category')}
                  </label>
                  <div className='flex flex-wrap gap-2'>
                    {categories.map((category) => (
                      <button
                        key={category.id}
                        onClick={() => handleCategoryChange(category.id)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          selectedCategory === category.id
                            ? 'bg-green-500 text-white'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                        }`}
                      >
                        {category.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sort (Mobile) */}
                <div className='sm:hidden'>
                  <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                    {t('common.sort')}
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      handleSortChange(
                        e.target.value as
                          | 'newest'
                          | 'popular'
                          | 'priceLow'
                          | 'priceHigh'
                          | 'rating'
                      )
                    }
                    className='w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500'
                  >
                    {sortOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Results Count */}
            {!productsLoading && products.length > 0 && (
              <div className='mt-4 text-sm text-gray-600 dark:text-gray-400'>
                {t('marketplace.showingResults', {
                  showing: products.length,
                  total: totalProducts,
                })}
              </div>
            )}
          </div>

          {/* Loading State */}
          {productsLoading && currentPage === 1 && (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'>
              {[...Array(8)].map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          )}

          {/* Products Grid */}
          {!productsLoading && products.length > 0 && (
            <>
              <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'>
                {products.map((product: Product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    locale={locale}
                    onLikeProduct={async (productId) => {
                      likeProductMutation.mutate({ productId, action: 'like' });
                    }}
                    onFollowShop={async (shopId) => {
                      followShopMutation.mutate({ shopId, action: 'follow' });
                    }}
                    onPlayGame={(productId) => {
                      playGameMutation.mutate({ productId });
                    }}
                    onBuyNow={(productId) => {
                      buyNowMutation.mutate({ productId });
                    }}
                    onShare={async (productId) => {
                      shareProductMutation.mutate({ productId, method: 'native' });
                    }}
                    likedProducts={new Set()}
                    followedShops={new Set()}
                    showBuyNow={true}
                  />
                ))}
              </div>

              {/* Load More Button */}
              {hasMore && (
                <div className='flex justify-center mt-8'>
                  <button
                    onClick={handleLoadMore}
                    disabled={productsLoading}
                    className='px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-medium hover:shadow-lg transform hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none'
                  >
                    {productsLoading ? (
                      <div className='flex items-center gap-2'>
                        <Loader2 className='w-4 h-4 animate-spin' />
                        {t('marketplace.loading')}
                      </div>
                    ) : (
                      t('marketplace.loadMore')
                    )}
                  </button>
                </div>
              )}
            </>
          )}

          {/* Empty State */}
          {!productsLoading && products.length === 0 && (
            <div className='text-center py-20'>
              <div className='w-24 h-24 mx-auto mb-6 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center'>
                <ShoppingBag className='w-12 h-12 text-gray-400' />
              </div>
              <h3 className='text-2xl font-bold text-gray-900 dark:text-white mb-4'>
                {t('marketplace.noProductsFound')}
              </h3>
              <p className='text-gray-600 dark:text-gray-400 max-w-md mx-auto mb-8'>
                {searchTerm || selectedCategory !== 'all'
                  ? t('shops.noShops.description')
                  : t('marketplace.noProductsDescription')}
              </p>

              {(searchTerm || selectedCategory !== 'all') && (
                <button
                  onClick={handleClearFilters}
                  className='px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-medium hover:shadow-lg transform hover:scale-105 transition-all'
                >
                  {t('marketplace.clearFilters')}
                </button>
              )}

              {/* Featured Products Fallback */}
              {featuredProducts.length > 0 && (
                <div className='mt-12'>
                  <h3 className='text-xl font-bold text-gray-900 dark:text-white mb-6'>
                    {t('marketplace.featuredProducts')}
                  </h3>
                  <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6'>
                    {featuredProducts.map((product: Product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        locale={locale}
                        onLikeProduct={async (productId) => {
                          likeProductMutation.mutate({ productId, action: 'like' });
                        }}
                        onFollowShop={async (shopId) => {
                          followShopMutation.mutate({ shopId, action: 'follow' });
                        }}
                        onPlayGame={(productId) => {
                          playGameMutation.mutate({ productId });
                        }}
                        onBuyNow={(productId) => {
                          buyNowMutation.mutate({ productId });
                        }}
                        onShare={async (productId) => {
                          shareProductMutation.mutate({
                            productId,
                            method: 'native',
                          });
                        }}
                        likedProducts={new Set()}
                        followedShops={new Set()}
                        showBuyNow={true}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Error State */}
          {productsError && (
            <div className='text-center py-20'>
              <div className='w-24 h-24 mx-auto mb-6 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center'>
                <X className='w-12 h-12 text-red-500' />
              </div>
              <h3 className='text-2xl font-bold text-gray-900 dark:text-white mb-4'>
                {t('shops.error.title')}
              </h3>
              <p className='text-gray-600 dark:text-gray-400 max-w-md mx-auto mb-8'>
                {t('shops.error.description')}
              </p>
              <button
                onClick={() => window.location.reload()}
                className='px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-medium hover:shadow-lg transform hover:scale-105 transition-all'
              >
                {t('common.tryAgain')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
