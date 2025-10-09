'use client';

// import { useAuth } from '@/hooks/useAuth'; // Commented out - will be implemented later
import { useRouter } from 'next/navigation';
import { memo, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Shop } from '../../../../types';
import { useFollowShop, useShareProduct } from '../api/mutations';
import { useShops } from '../api/queries';

// Import optimized components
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
  // const { user } = useAuth(); // Commented out - will be implemented later
  const router = useRouter();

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

  // Extract shops and categories
  const shops = shopsData || [];
  const categories = useMemo(() => {
    const cats = new Set(shops.map((shop: Shop) => shop.categories).flat());
    return Array.from(cats).sort();
  }, [shops]);

  // Memoized handlers to prevent unnecessary re-renders
  const handleFollowShop = useCallback(
    async (shopId: string) => {
      // TODO: Implement authentication check
      // if (!user) {
      //     toast.error(t('auth.loginRequired'));
      //     return;
      // }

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
        console.error('Follow shop error:', error);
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
        console.error('Share failed:', error);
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
                    className={`grid gap-6 ${viewMode === 'grid'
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
