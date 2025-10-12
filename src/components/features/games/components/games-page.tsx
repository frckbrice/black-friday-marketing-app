'use client';

import { DesktopHeader } from '@/components/home/components/DesktopHeader';
import { MobileNavigation } from '@/components/home/components/MobileNavigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useGamification } from '@/lib/hooks/useGamification';
import {
  Building2,
  Clock,
  Gamepad2,
  Gift,
  Loader2,
  Search,
  Trophy,
  Users,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

// Import API hooks
import { useJoinGame, useShareGame } from '../api/mutations';
import {
  useCategories,
  useCategoryCounts,
  useGames,
  useGameStats,
} from '../api/queries';
import AdBanner from './AdBanner';
import { CategoryTabs } from './CategoryTabs';
import { GameCard } from './game-card';
import { VendorBanner } from './VendorBanner';

// Lazy load heavy components to reduce initial bundle size and memory usage
import dynamic from 'next/dynamic';

const FeaturedProducts = dynamic(() => import('./FeaturedProducts'), {
  loading: () => (
    <div className='animate-pulse space-y-4'>
      <div className='h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3'></div>
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'>
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className='h-48 bg-gray-200 dark:bg-gray-700 rounded-lg'
          ></div>
        ))}
      </div>
    </div>
  ),
  ssr: false,
});

const TopShops = dynamic(() => import('./TopShops'), {
  loading: () => (
    <div className='animate-pulse space-y-4'>
      <div className='h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3'></div>
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className='h-32 bg-gray-200 dark:bg-gray-700 rounded-lg'
          ></div>
        ))}
      </div>
    </div>
  ),
  ssr: false,
});

const PersonalizedRecommendations = dynamic(
  () => import('./PersonalizedRecommendations'),
  {
    loading: () => (
      <div className='animate-pulse space-y-4'>
        <div className='h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3'></div>
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'>
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className='h-48 bg-gray-200 dark:bg-gray-700 rounded-lg'
            ></div>
          ))}
        </div>
      </div>
    ),
    ssr: false,
  }
);

// Import shop API hooks
import {
  useBuyNow,
  useFollowShop,
  useLikeProduct,
  usePlayGame,
  useShareProduct,
  useTrackBannerClick,
} from '@/components/features/shops/api/mutations';
import {
  useFeaturedProducts,
  usePersonalizedProducts,
  useTopShops,
  useVendorBanners,
} from '@/components/features/shops/api/queries';
import { GameCategory, LotteryGame } from '../api/types';
import StatsCard from './stats-cards';

// Skeleton loading component for instant perceived performance
const GameCardSkeleton = () => (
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

// Category skeleton for instant loading
const CategorySkeleton = () => (
  <div className='animate-pulse flex-shrink-0 min-w-[140px] max-w-[160px] h-[120px]'>
    <div className='bg-gray-200 dark:bg-gray-700 rounded-2xl h-full'></div>
  </div>
);

// Performance optimized components
const SearchInput = ({
  searchTerm,
  onSearch,
}: {
  searchTerm: string;
  onSearch: (term: string) => void;
}) => {
  const searchTimeoutRef = useRef<NodeJS.Timeout>(null);
  const { t } = useTranslation();

  const handleInputChange = useCallback(
    (value: string) => {
      onSearch(value);

      // Debounced search
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }

      searchTimeoutRef.current = setTimeout(() => {
        // Additional search logic could go here
      }, 300);
    },
    [onSearch]
  );

  return (
    <div className='relative max-w-md mx-auto'>
      <div className='absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none'>
        <Search className='h-5 w-5 text-gray-400' />
      </div>
      <input
        type='text'
        value={searchTerm}
        onChange={e => handleInputChange(e.target.value)}
        placeholder={t('games.searchPlaceholder')}
        className='w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-2xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent shadow-sm'
      />
    </div>
  );
};

export function GamesPage({ locale }: { locale: string }) {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { awardGamePlayPoints } = useGamification();

  // PERFORMANCE: Use all hooks normally (safer for production)
  // But we'll lazy load the components that use this data

  const { data: topShops = [], isLoading: shopsLoading } = useTopShops(6);
  const { data: featuredProducts = [], isLoading: featuredLoading } =
    useFeaturedProducts(8);
  const { data: personalizedProducts = [], isLoading: personalizedLoading } =
    usePersonalizedProducts(user?.id || '', 8);
  const { data: vendorBanners = [], isLoading: bannersLoading } =
    useVendorBanners(5);

  // Mutations
  const followShopMutation = useFollowShop();
  const likeProductMutation = useLikeProduct();
  const shareProductMutation = useShareProduct();
  const playGameMutation = usePlayGame();
  const buyNowMutation = useBuyNow();
  const trackBannerClickMutation = useTrackBannerClick();

  // State management
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [allGames, setAllGames] = useState<LotteryGame[]>([]);

  // API hooks with caching strategy
  const {
    data: categoriesData = [],
    isLoading: categoriesLoading,
    error: categoriesError,
  } = useCategories();

  const {
    data: gamesData,
    isLoading: gamesLoading,
    error: gamesError,
  } = useGames({
    category: selectedCategory,
    search: searchTerm,
    limit: 12,
    page: currentPage,
  });

  const { data: stats, isLoading: statsLoading } = useGameStats();
  const { data: categoryCountsData = {}, isLoading: countsLoading } =
    useCategoryCounts();

  const { mutate: joinGame } = useJoinGame();
  const { mutate: shareGame } = useShareGame();

  // Event handlers
  const handleCategorySelect = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId);
    setCurrentPage(1); // Reset to first page when category changes
    setAllGames([]); // Clear accumulated games
  }, []);

  const handleSearchChange = useCallback((term: string) => {
    setSearchTerm(term);
    setCurrentPage(1); // Reset to first page when search changes
    setAllGames([]); // Clear accumulated games
  }, []);

  const handleLoadMore = useCallback(() => {
    if (gamesData?.hasMore && !gamesLoading) {
      setCurrentPage(prev => prev + 1);
    }
  }, [gamesData?.hasMore, gamesLoading]);

  const handleBecomeVendor = useCallback(() => {
    if (!user) {
      toast.error(t('auth.loginRequired'));
      router.push('/auth/login');
      return;
    }

    // Check if user is already a vendor or admin
    if (user.role === 'VENDOR') {
      toast.info(t('vendor.alreadyVendor'));
      router.push('/vendor-dashboard');
      return;
    }

    if (user.role === 'ADMIN') {
      toast.info(t('vendor.adminNoNeed'));
      router.push('/admin');
      return;
    }

    // Only regular users can apply to become vendors
    router.push('/vendor-application');
  }, [user, router, t]);

  // Computed values
  const allCategories = useMemo(() => {
    // Ensure we don't have duplicate 'all' categories
    const existingCategories = categoriesData.filter(cat => cat.id !== 'all');
    const categories = [
      { id: 'all', name: t('games.categories.all'), icon: '🎮' },
      ...existingCategories,
    ];
    return categories;
  }, [categoriesData, t]);

  // Accumulate games for infinite scroll
  useEffect(() => {
    if (gamesData?.data) {
      if (currentPage === 1) {
        // First page or filter change - replace games
        setAllGames(gamesData.data);
      } else {
        // Subsequent pages - append games
        setAllGames(prev => [...prev, ...gamesData.data]);
      }
    }
  }, [gamesData?.data, currentPage]);

  // Use accumulated games for display
  const filteredGames = allGames;

  // Use independent category counts for accuracy
  const gamesCounts = useMemo(() => {
    return categoryCountsData || {};
  }, [categoryCountsData]);

  const loading = gamesLoading || categoriesLoading || countsLoading;

  // Debug logging
  // console.log('GamesPage VendorBanner data:', {
  //   vendorBannersLength: vendorBanners?.length || 0,
  //   vendorBannersLoading: bannersLoading,
  //   vendorBannersError: null,
  // });

  if (categoriesError || gamesError) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <div className='text-center'>
          <h2 className='text-2xl font-bold text-red-600 mb-4'>
            {t('games.errors.loadingGames')}
          </h2>
          <p className='text-gray-600 dark:text-gray-400'>
            {categoriesError?.message ||
              gamesError?.message ||
              t('games.errors.somethingWentWrong')}
          </p>
        </div>
      </div>
    );
  }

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
      <div className='pt-4 sm:pt-20 pb-24 md:pb-8'>
        {/* Stats Cards Section - Reduced top spacing for mobile */}
        {stats && (
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4 sm:mb-8'>
            <div className='grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6'>
              <StatsCard
                icon={<Trophy className='w-6 h-6' />}
                number={stats.totalGames.toString()}
                label={t('games.stats.activeGames')}
                trend='+12%'
                trendValue={12}
              />
              <StatsCard
                icon={<Users className='w-6 h-6' />}
                number={`${Math.max(700, stats.totalParticipants || 0).toLocaleString()}+`}
                label={t('games.stats.happyPlayers')}
                trend='+38%'
                trendValue={38}
              />
              <StatsCard
                icon={<Gift className='w-6 h-6' />}
                number={`${Math.max(2.5, Math.round((stats.totalPrizeValue || 0) / 10000)).toLocaleString()}M+ FCFA`}
                label={t('games.stats.prizeValue')}
                trend='+45%'
                trendValue={45}
              />
              <StatsCard
                icon={<Clock className='w-6 h-6' />}
                number={stats.activeGames.toString()}
                label={t('games.stats.liveNow')}
                trend='+8%'
                trendValue={8}
              />
            </div>
          </div>
        )}

        {/* Vendor Banner */}
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12'>
          <VendorBanner
            banners={vendorBanners || []}
            onBannerClick={bannerId => {
              trackBannerClickMutation.mutate({ bannerId });
            }}
          />
        </div>

        {/* Search Bar - Moved up */}
        <div className='max-w-7xl mx-auto px-4 sm:px-6  mb-6 sm:mb-8'>
          <SearchInput searchTerm={searchTerm} onSearch={handleSearchChange} />
        </div>

        {/* Category Tabs - Moved to hero section position */}
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12'>
          {categoriesLoading && allCategories.length === 0 ? (
            <div className='relative mb-10'>
              <div className='text-center mb-8'>
                <div className='h-8 bg-gray-200 dark:bg-gray-700 rounded w-64 mx-auto mb-2'></div>
                <div className='h-4 bg-gray-200 dark:bg-gray-700 rounded w-48 mx-auto'></div>
              </div>
              <div className='flex overflow-x-auto scrollbar-hide space-x-4 px-12 py-4'>
                {[...Array(6)].map((_, i) => (
                  <CategorySkeleton key={i} />
                ))}
              </div>
            </div>
          ) : (
            <CategoryTabs
              categories={allCategories as GameCategory[]}
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategorySelect}
              gamesCounts={gamesCounts}
            />
          )}
        </div>

        {/* Vendor Application CTA */}
        {user && user.role === 'USER' && (
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 sm:mb-16'>
            <div className='bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 rounded-2xl sm:rounded-3xl p-6 sm:p-8 text-white text-center relative overflow-hidden'>
              <div className='absolute inset-0 bg-black/20' />
              <div className='relative z-10'>
                <div className='flex items-center justify-center mb-4 sm:mb-6'>
                  <div className='p-3 sm:p-4 bg-white/20 backdrop-blur-sm rounded-xl sm:rounded-2xl'>
                    <Building2 className='w-6 h-6 sm:w-8 sm:h-8' />
                  </div>
                </div>
                <h2 className='text-2xl sm:text-3xl font-bold mb-3 sm:mb-4 leading-tight'>
                  {t('vendor.createYourOwn')}
                </h2>
                <p className='text-purple-100 mb-6 sm:mb-8 max-w-2xl mx-auto text-base sm:text-lg leading-relaxed'>
                  {t('vendor.joinPlatform')}
                </p>
                <button
                  onClick={handleBecomeVendor}
                  disabled={false} // Removed applicationLoading
                  className='px-6 sm:px-8 py-3 sm:py-4 bg-white text-purple-600 rounded-xl sm:rounded-2xl font-bold text-base sm:text-lg hover:bg-purple-50 transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl disabled:opacity-70'
                >
                  {t('vendor.becomeVendorToday')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Games Grid Section */}
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12'>
          {/* Optimistic Loading - Show skeletons only for initial load */}
          {loading && filteredGames.length === 0 && (
            <div className='mb-6 sm:mb-8'>
              <div className='flex flex-col sm:flex-row sm:items-center mb-4 sm:mb-8 space-y-4 sm:space-y-0'>
                <div className='flex items-center'>
                  <div className='p-2 sm:p-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl text-white mr-3 sm:mr-4'>
                    <Users className='w-5 h-5 sm:w-6 sm:h-6' />
                  </div>
                  <div>
                    <div className='h-8 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-2'></div>
                    <div className='h-4 bg-gray-200 dark:bg-gray-700 rounded w-64'></div>
                  </div>
                </div>
              </div>

              {/* Mobile skeleton */}
              <div className='block sm:hidden'>
                <div className='flex overflow-x-auto scrollbar-hide space-x-4 pb-4'>
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className='flex-shrink-0 w-72'>
                      <GameCardSkeleton />
                    </div>
                  ))}
                </div>
              </div>

              {/* Desktop skeleton */}
              <div className='hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-8'>
                {[...Array(8)].map((_, i) => (
                  <GameCardSkeleton key={i} />
                ))}
              </div>
            </div>
          )}

          {/* Games Grid - Always show if we have data */}
          {filteredGames.length > 0 && (
            <div className='mb-6 sm:mb-8'>
              <div className='flex flex-col sm:flex-row sm:items-center mb-4 sm:mb-8 space-y-4 sm:space-y-0'>
                <div className='flex items-center'>
                  <div className='p-2 sm:p-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl text-white mr-3 sm:mr-4'>
                    <Users className='w-5 h-5 sm:w-6 sm:h-6' />
                  </div>
                  <div>
                    <h2 className='text-xl sm:text-3xl font-bold text-gray-900 dark:text-white leading-tight'>
                      {t('games.yourGames')}
                    </h2>
                    <p className='text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1'>
                      {t('games.yourGamesDescription')}
                    </p>
                  </div>
                </div>
              </div>
              {/* Mobile: Horizontal scroll, Desktop: Grid */}
              <div className='block sm:hidden'>
                <div
                  className='flex overflow-x-auto scrollbar-hide space-x-4 pb-4'
                  style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                  {filteredGames.map((game: LotteryGame) => (
                    <div key={game.id} className='group flex-shrink-0 w-72'>
                      <GameCard game={game} />
                    </div>
                  ))}
                </div>
              </div>
              <div className='hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-8'>
                {filteredGames.map((game: LotteryGame) => (
                  <div key={game.id} className='group'>
                    <GameCard game={game} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && filteredGames.length === 0 && (
            <div className='text-center py-16 sm:py-20 mb-8 sm:mb-12'>
              <div className='w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-4 sm:mb-6 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center'>
                <Gamepad2 className='w-10 h-10 sm:w-12 sm:h-12 text-gray-400' />
              </div>
              <h3 className='text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3 sm:mb-4 leading-tight'>
                {searchTerm
                  ? t('games.empty.noGamesMatch')
                  : t('games.empty.noGamesFound')}
              </h3>
              <p className='text-sm sm:text-base text-gray-600 dark:text-gray-400 max-w-md mx-auto mb-6 sm:mb-8 leading-relaxed'>
                {searchTerm
                  ? t('games.empty.tryAdjusting')
                  : t('games.empty.noGamesAvailable')}
              </p>
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className='px-5 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg sm:rounded-xl font-medium text-sm sm:text-base hover:shadow-lg transform hover:scale-105 transition-all'
                >
                  {t('games.empty.clearSearch')}
                </button>
              )}
            </div>
          )}

          {/* Load More Button for Infinite Scroll */}
          {filteredGames.length > 0 && gamesData?.hasMore && (
            <div className='flex justify-center mt-8'>
              <button
                onClick={handleLoadMore}
                disabled={gamesLoading}
                className='px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg font-medium hover:shadow-lg transform hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none'
              >
                {gamesLoading ? (
                  <div className='flex items-center gap-2'>
                    <Loader2 className='w-4 h-4 animate-spin' />
                    {t('games.loading', 'Loading...')}
                  </div>
                ) : (
                  t('games.loadMore', 'Load More Games')
                )}
              </button>
            </div>
          )}
        </div>

        {/* Top Shops */}
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12'>
          <Suspense
            fallback={
              <div className='animate-pulse space-y-4'>
                <div className='h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3'></div>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
                  {[...Array(3)].map((_, i) => (
                    <div
                      key={i}
                      className='h-32 bg-gray-200 dark:bg-gray-700 rounded-lg'
                    ></div>
                  ))}
                </div>
              </div>
            }
          >
            <TopShops shops={topShops} loading={shopsLoading} />
          </Suspense>
        </div>

        {/* Featured Products */}
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12'>
          <Suspense
            fallback={
              <div className='animate-pulse space-y-4'>
                <div className='h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3'></div>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'>
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className='h-48 bg-gray-200 dark:bg-gray-700 rounded-lg'
                    ></div>
                  ))}
                </div>
              </div>
            }
          >
            <FeaturedProducts
              products={featuredProducts}
              locale={locale}
              onLikeProduct={async productId => {
                likeProductMutation.mutate({ productId, action: 'like' });
              }}
              onFollowShop={async shopId => {
                followShopMutation.mutate({ shopId, action: 'follow' });
              }}
              onPlayGame={productId => {
                playGameMutation.mutate({ productId });
              }}
              onBuyNow={productId => {
                buyNowMutation.mutate({ productId });
              }}
              onShare={async productId => {
                shareProductMutation.mutate({ productId, method: 'native' });
              }}
              likedProducts={new Set()}
              followedShops={new Set()}
              loading={featuredLoading}
            />
          </Suspense>
        </div>

        {/* Personalized Recommendations */}
        {user && personalizedProducts.length > 0 && (
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-12'>
            <Suspense
              fallback={
                <div className='animate-pulse space-y-4'>
                  <div className='h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3'></div>
                  <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'>
                    {[...Array(4)].map((_, i) => (
                      <div
                        key={i}
                        className='h-48 bg-gray-200 dark:bg-gray-700 rounded-lg'
                      ></div>
                    ))}
                  </div>
                </div>
              }
            >
              <PersonalizedRecommendations
                products={personalizedProducts}
                locale={locale}
                onLikeProduct={async productId => {
                  likeProductMutation.mutate({ productId, action: 'like' });
                }}
                onFollowShop={async shopId => {
                  followShopMutation.mutate({ shopId, action: 'follow' });
                }}
                onPlayGame={productId => {
                  playGameMutation.mutate({ productId });
                }}
                onBuyNow={productId => {
                  buyNowMutation.mutate({ productId });
                }}
                onShare={async productId => {
                  shareProductMutation.mutate({ productId, method: 'native' });
                }}
                likedProducts={new Set()}
                followedShops={new Set()}
                loading={personalizedLoading}
              />
            </Suspense>
          </div>
        )}

        {/* Bottom Ad Banner */}
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-20'>
          <AdBanner
            type='wide'
            title={t('games.vip.joinVipClub')}
            description={t('games.vip.exclusiveAccess')}
            imageUrl='/en/images/bf.png'
            ctaText={t('games.vip.joinVip')}
            ctaUrl='/vendor-application'
            company={{
              name: 'BlackFriday',
              logo: '/icons/lottery_logo.jpeg',
            }}
            className='shadow-2xl border-0 bg-gradient-to-r from-blue-600 via-indigo-700 to-purple-800'
          />
        </div>
      </div>
    </div>
  );
}
