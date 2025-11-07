'use client';

import { Button } from '@/components/ui/Button';
import { LocaleSwitcherCompact } from '@/components/ui/LocaleSwitcher';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/lib/contexts/AuthContext';
import { ArrowLeft, ShoppingCart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { memo, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Shop } from '../../../../types';
import { useFollowShop, useShareProduct } from '../api/mutations';
import { useShops } from '../api/queries';

// Import optimized components
import { logger } from '../../../../lib/utils/logger';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { ShopCard } from './ShopCard';
import { ShopCardSkeleton } from './ShopCardSkeleton';
import { ShopFilters } from './ShopFilters';
import { ShopsStats } from './ShopsStats';

interface ShopsPageProps {
  locale: string;
}

export const ShopsPage = memo<ShopsPageProps>(({ locale }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const router = useRouter();
  const { state: cartState } = useCart();

  // State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [followedShops, setFollowedShops] = useState<Set<string>>(new Set());

  // API hooks
  const {
    data: shopsData,
    isLoading,
    error,
  } = useShops({
    search: searchTerm,
    category: selectedCategory === 'all' ? undefined : selectedCategory,
    limit: 50,
  });

  const followShopMutation = useFollowShop();
  const shareProductMutation = useShareProduct();

  // Extract shops and categories - memoized to prevent unnecessary re-renders
  const shops = useMemo(() => shopsData || [], [shopsData]);

  const categories = useMemo(() => {
    const cats = new Set(shops.map((shop: Shop) => shop.categories).flat());
    return Array.from(cats).sort();
  }, [shops]);

  // Memoized handlers to prevent unnecessary re-renders
  const handleFollowShop = useCallback(
    async (shopId: string) => {
      // Authentication check
      if (!user) {
        toast.error(t('auth.loginRequired'));
        logger.warn('Unauthorized shop follow attempt', { shopId });
        return;
      }

      try {
        await followShopMutation.mutateAsync({ shopId, action: 'follow' });
        setFollowedShops(prev => {
          const newSet = new Set(prev);
          if (newSet.has(shopId)) {
            newSet.delete(shopId);
            toast.success(t('shops.unfollowed'));
          } else {
            newSet.add(shopId);
            toast.success(t('shops.followed'));
          }
          return newSet;
        });
      } catch (error) {
        toast.error(t('common.error'));
      }
    },
    [followShopMutation, t]
  );

  const handleShareShop = useCallback(
    async (shop: { id: string; name: string; description: string }) => {
      const url = `${window.location.origin}/${locale}/shops/${shop.id}`;
      const shareData = {
        title: shop.name,
        text: shop.description,
        url: url,
      };

      try {
        if (navigator.share && navigator.canShare?.(shareData)) {
          await navigator.share(shareData);
          shareProductMutation.mutate({ productId: shop.id, method: 'native' });
        } else {
          await navigator.clipboard.writeText(url);
          shareProductMutation.mutate({
            productId: shop.id,
            method: 'clipboard',
          });
          toast.success(t('common.linkCopied'));
        }
      } catch (error) {
        logger.error('Share failed:', error);
        // Share failed silently
      }
    },
    [locale, shareProductMutation, t]
  );

  const handleViewShop = useCallback(
    (shopId: string) => {
      router.push(`/${locale}/shops/${shopId}`);
    },
    [router, locale]
  );

  const handleClearFilters = useCallback(() => {
    setSearchTerm('');
    setSelectedCategory('all');
  }, []);

  // Filter shops based on search and category
  const filteredShops = useMemo(() => {
    return shops.filter((shop: Shop) => {
      const matchesSearch =
        searchTerm === '' ||
        shop.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        shop.description.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === 'all' ||
        shop.categories.includes(selectedCategory);

      return matchesSearch && matchesCategory;
    });
  }, [shops, searchTerm, selectedCategory]);

  // Early returns for error and loading states
  if (error) {
    return <ErrorState />;
  }

  return (
    <div className='min-h-screen bg-gray-50 dark:bg-gray-900'>
      {/* Header Bar - Consistent with Shop Pages */}
      <div className='sticky top-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-700'>
        <div className='max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-2 sm:py-3 flex items-center justify-between'>
          <Button
            variant='ghost'
            size='sm'
            onClick={() => router.push(`/${locale}/games`)}
            className='flex items-center gap-1 sm:gap-2 text-sm sm:text-base px-2 sm:px-3 active:scale-95 transform transition-transform'
          >
            <ArrowLeft className='w-4 h-4 sm:w-5 sm:h-5' />
            <span className='hidden sm:inline'>{t('common.back')}</span>
          </Button>

          {/* Cart, Language Switcher, and Theme Toggle */}
          <div className='flex items-center gap-1'>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => router.push(`/${locale}/cart`)}
              className='p-2 relative'
              aria-label={`${t('common.cart')} - ${cartState.itemCount} ${t('common.items')}`}
            >
              <ShoppingCart className='w-4 h-4 sm:w-5 sm:h-5' />
              {cartState.itemCount > 0 && (
                <span className='absolute -top-0.5 -right-0.5 bg-orange-600 text-white text-xs rounded-full w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center font-semibold text-[10px] sm:text-xs'>
                  {cartState.itemCount > 9 ? '9+' : cartState.itemCount}
                </span>
              )}
            </Button>
            <LocaleSwitcherCompact />
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className='max-w-7xl mx-auto py-6'>
        {/* Page Header */}
        <div className='px-4 sm:px-6 lg:px-8 mb-8'>
          <h1 className='text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-3 leading-tight'>
            {t('shops.title')}
          </h1>
          <p className='text-lg text-gray-600 dark:text-gray-400'>
            {t('shops.subtitle')}
          </p>
        </div>

        {/* Filters */}
        <div className='px-4 sm:px-6 lg:px-8'>
          <ShopFilters
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
          />
        </div>

        {/* Results */}
        {isLoading ? (
          <div className='px-4 sm:px-6 lg:px-8'>
            <ShopCardSkeleton viewMode={viewMode} />
          </div>
        ) : filteredShops.length === 0 ? (
          <div className='px-4 sm:px-6 lg:px-8'>
            <EmptyState onClearFilters={handleClearFilters} />
          </div>
        ) : (
          <>
            {/* Mobile: Horizontal Scroll */}
            <div className='block md:hidden'>
              <div className='overflow-x-auto scrollbar-hide px-4 pb-4'>
                <div className='flex gap-4 min-w-max'>
                  {filteredShops.map((shop: Shop) => (
                    <div key={shop.id} className='w-[280px] flex-shrink-0'>
                      <ShopCard
                        shop={shop}
                        isFollowed={followedShops.has(shop.id)}
                        onFollow={handleFollowShop}
                        onShare={handleShareShop}
                        onView={handleViewShop}
                      />
                    </div>
                  ))}
                </div>
              </div>
              {/* Swipe Hint */}
              <div className='text-center py-2'>
                <p className='text-xs text-gray-400 dark:text-gray-600 font-medium'>
                  ← Swipe to see more shops →
                </p>
              </div>
            </div>

            {/* Desktop: Grid View */}
            <div className='hidden md:block px-4 sm:px-6 lg:px-8'>
              <div
                className={`grid gap-6 ${
                  viewMode === 'grid'
                    ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-1'
                }`}
              >
                {filteredShops.map((shop: Shop) => (
                  <ShopCard
                    key={shop.id}
                    shop={shop}
                    isFollowed={followedShops.has(shop.id)}
                    onFollow={handleFollowShop}
                    onShare={handleShareShop}
                    onView={handleViewShop}
                  />
                ))}
              </div>
            </div>
          </>
        )}

        {/* Stats */}
        <div className='px-4 sm:px-6 lg:px-8'>
          <ShopsStats showing={filteredShops.length} total={shops.length} />
        </div>
      </div>
    </div>
  );
});

ShopsPage.displayName = 'ShopsPage';
