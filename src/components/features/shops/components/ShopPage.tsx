'use client';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/lib/contexts/AuthContext';
import { Product, Review, Shop, ShopBanner } from '@/types';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Grid,
  Heart,
  List,
  MessageCircle,
  Search,
  Share2,
  ShoppingCart,
  Star,
  Users,
  Verified,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import {
  memo,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Footer } from '../../../globals/footer';
import OptimizedImage from '../../../performance/OptimizedImage';
import { ReviewList } from '../../reviews';
import {
  useCreateReview,
  useDeleteReview,
  useMarkReviewHelpful,
  useReplyToReview,
  useReportReview,
  useReviews,
  useReviewStats,
  useUpdateReview,
} from '../../reviews/api';
import { ShopInfoModal } from './ShopInfoModal';

// Helper function to get proper image URL with Firebase Storage support

const getImageUrl = (
  imageUrl: string | undefined,
  type: 'banner' | 'logo'
): string => {
  // If no URL provided, use placeholder
  if (!imageUrl) {
    return type === 'banner'
      ? 'https://via.placeholder.com/800x400/6366f1/ffffff?text=Shop+Banner'
      : 'https://via.placeholder.com/200x200/6366f1/ffffff?text=Logo';
  }

  // If it's already a full URL (Firebase Storage URL), return as is
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }

  // If it's a local path, return as is (works for both dev and production)
  if (imageUrl.startsWith('/')) {
    return imageUrl;
  }

  // If it's a relative path without leading slash, add it
  if (!imageUrl.startsWith('/')) {
    return '/' + imageUrl;
  }

  // Fallback to placeholders
  return type === 'banner'
    ? 'https://via.placeholder.com/800x400/6366f1/ffffff?text=Shop+Banner'
    : 'https://via.placeholder.com/200x200/6366f1/ffffff?text=Logo';
};

// Import optimized components
import Image from 'next/image';
import { Input } from '../../../ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../ui/select';
import { MarketplacePaymentModal } from '../../games/components/MarketplacePaymentModal';
import { ProductCard } from '../../games/components/ProductCard';
import {
  useBuyNow,
  useFollowShop,
  useLikeProduct,
  usePlayGame,
  useShareProduct,
} from '../api/mutations';
import { useShop, useShopsProducts } from '../api/queries';

interface ShopPageProps {
  shopId: string;
  locale: string;
}

// Memoized Shop Header Component for performance
const ShopHeader = memo(
  ({
    shop,
    isFollowed,
    onFollow,
    onShare,
    onChat,
  }: {
    shop: Shop;
    isFollowed: boolean;
    onFollow: () => void;
    onShare: () => void;
    onChat: () => void;
  }) => {
    const { t } = useTranslation();

    return (
      <div className='relative'>
        {/* Hero Banner */}
        <div className='relative h-48 sm:h-64 lg:h-80 overflow-hidden'>
          {/* Use shop banners if available, otherwise fall back to bannerUrl */}
          {shop.banners && shop.banners.length > 0 ? (
            <div className='relative w-full h-full'>
              {shop.banners.map((banner, index) => (
                <div
                  key={banner.id}
                  className={`absolute inset-0 transition-all duration-1000 ease-in-out ${
                    index === 0 ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <OptimizedImage
                    src={getImageUrl(banner.imageUrl, 'banner')}
                    alt={banner.title || shop.name}
                    fill
                    className='object-cover'
                    priority={index === 0}
                    sizes='(max-width: 768px) 100vw, (max-width: 1200px) 100vw, 100vw'
                  />
                </div>
              ))}
            </div>
          ) : (
            <OptimizedImage
              src={getImageUrl(shop.bannerUrl, 'banner')}
              alt={shop.name}
              fill
              className='object-cover'
              priority
              sizes='(max-width: 768px) 100vw, (max-width: 1200px) 100vw, 100vw'
            />
          )}
          <div className='absolute inset-0 bg-gradient-to-t from-black/30 via-black/10 to-transparent' />

          {/* Shop Info Overlay */}
          <div className='absolute bottom-0 left-0 right-0 p-4 sm:p-6 text-white'>
            <div className='flex flex-col sm:flex-row sm:items-end gap-4'>
              <div className='relative'>
                <OptimizedImage
                  src={getImageUrl(shop.logoUrl, 'logo')}
                  alt={shop.name}
                  width={80}
                  height={80}
                  className='w-16 h-16 sm:w-20 sm:h-20 rounded-full border-4 border-white shadow-lg object-cover'
                />
                {shop.isVerified && (
                  <Verified className='absolute -bottom-1 -right-1 w-4 h-4 sm:w-6 sm:h-6 text-blue-500 bg-white rounded-full p-0.5 sm:p-1' />
                )}
              </div>

              <div className='flex-1 min-w-0'>
                <h1 className='text-xl sm:text-2xl lg:text-3xl font-bold truncate'>
                  {shop.name}
                </h1>
                <p className='text-sm sm:text-base opacity-90 mt-1 line-clamp-2'>
                  {shop.description}
                </p>

                <div className='hidden sm:flex flex-wrap items-center gap-4 mt-3 text-xs sm:text-sm'>
                  <div className='flex items-center gap-1'>
                    <Users className='w-4 h-4' />
                    <span>
                      {(shop.followersCount || 0).toLocaleString()}{' '}
                      {t('marketplace.followers')}
                    </span>
                  </div>
                  <div className='flex items-center gap-1'>
                    <Star className='w-4 h-4 fill-yellow-400 text-yellow-400' />
                    <span>{shop.rating?.toFixed(1) || '0.0'}</span>
                    <span className='opacity-75'>
                      ({(shop.reviewsCount || 0).toLocaleString()}{' '}
                      {t('marketplace.reviews')})
                    </span>
                  </div>
                  {/* <div className='flex items-center gap-1'>
                    <Eye className='w-4 h-4' />
                    <span>
                      {(shop?.viewsCount || 0).toLocaleString()}{' '}
                      {t('marketplace.views')}
                    </span>
                  </div> */}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className='bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 py-4'>
          <div className='flex flex-wrap gap-2 sm:gap-3'>
            <Button
              variant={isFollowed ? 'outline' : 'default'}
              size='sm'
              onClick={onFollow}
              className='flex-1 sm:flex-none'
            >
              {isFollowed ? (
                <>
                  <Heart className='w-4 h-4 mr-2 fill-current' />
                  {t('marketplace.following')}
                </>
              ) : (
                <>
                  <Heart className='w-4 h-4 mr-2' />
                  {t('marketplace.follow')}
                </>
              )}
            </Button>
            <Button
              variant='outline'
              size='sm'
              onClick={onChat}
              className='flex items-center gap-2'
            >
              <MessageCircle className='w-4 h-4' />
              <span className='hidden sm:inline'>{t('marketplace.chat')}</span>
            </Button>
            <Button
              variant='outline'
              size='sm'
              onClick={onShare}
              className='flex items-center gap-2'
            >
              <Share2 className='w-4 h-4' />
              <span className='hidden sm:inline'>{t('marketplace.share')}</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }
);

ShopHeader.displayName = 'ShopHeader';

// Memoized Product Grid Component
const ProductGrid = memo(
  ({
    products,
    viewMode,
    isLoading,
    locale,
  }: {
    products: Product[];
    viewMode: 'grid' | 'list';
    isLoading: boolean;
    locale: string;
  }) => {
    if (isLoading) {
      return (
        <div
          className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'}`}
        >
          {[...Array(8)].map((_, i) => (
            <div key={i} className='space-y-3'>
              <Skeleton className='h-48 w-full rounded-lg' />
              <Skeleton className='h-4 w-3/4' />
              <Skeleton className='h-4 w-1/2' />
            </div>
          ))}
        </div>
      );
    }

    if (products.length === 0) {
      return (
        <Card className='p-8 text-center'>
          <div className='max-w-sm mx-auto'>
            <ShoppingCart className='w-16 h-16 mx-auto text-gray-400 mb-4' />
            <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-2'>
              No Products Found
            </h3>
            <p className='text-gray-600 dark:text-gray-400'>
              This shop doesn&apos;t have any products matching your criteria
              yet.
            </p>
          </div>
        </Card>
      );
    }

    return (
      <div
        className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'}`}
      >
        {products.map((product: Product) => (
          <Suspense
            key={product.id}
            fallback={<Skeleton className='h-48 w-full rounded-lg' />}
          >
            <ProductCard product={product} locale={locale} />
          </Suspense>
        ))}
      </div>
    );
  }
);

ProductGrid.displayName = 'ProductGrid';

// Enhanced Banner Carousel Component
const BannerCarousel = memo(
  ({
    banners,
    currentShopId,
  }: {
    banners: ShopBanner[];
    currentShopId: string;
  }) => {
    const [currentSlide, setCurrentSlide] = useState(0);
    const router = useRouter();

    const nextSlide = useCallback(() => {
      setCurrentSlide(prev => (prev + 1) % banners.length);
    }, [banners.length]);

    const prevSlide = useCallback(() => {
      setCurrentSlide(prev => (prev - 1 + banners.length) % banners.length);
    }, [banners.length]);

    // Auto-advance carousel
    useEffect(() => {
      if (banners.length <= 1) return;

      const interval = setInterval(nextSlide, 6000);
      return () => clearInterval(interval);
    }, [nextSlide, banners.length]);

    if (!banners || banners.length === 0) return null;

    return (
      <div className='relative w-full h-full group'>
        {/* Banner Images */}
        {banners.map((banner, index) => (
          <div
            key={banner.id}
            className={`absolute inset-0 transition-all duration-1000 ease-in-out ${
              index === currentSlide
                ? 'opacity-100 scale-100'
                : 'opacity-0 scale-105'
            }`}
          >
            {/* Image Layer - z-0 */}
            <div className='absolute inset-0 z-0'>
              {/* Temporary test with regular img tag */}
              <img
                src={getImageUrl(banner.imageUrl, 'banner')}
                alt={banner.title}
                className='w-full h-full object-cover'
                onLoad={() =>
                  console.log(
                    '✅ Banner carousel image loaded successfully:',
                    banner.title
                  )
                }
                onError={error =>
                  console.error(
                    '❌ Banner carousel image failed to load:',
                    banner.title,
                    error
                  )
                }
              />
            </div>

            {/* Enhanced Overlay - z-10 */}
            <div className='absolute inset-0 z-10 bg-gradient-to-r from-black/30 via-black/10 to-transparent sm:from-black/80 sm:via-black/40' />

            {/* Banner Content - z-20 */}
            <div className='absolute inset-0 z-20 flex items-end pb-6 '>
              <div className='max-w-7xl mx-auto px-6 w-full'>
                <div className='max-w-xl transform transition-all duration-700 group-hover:translate-x-2'>
                  <div className='bg-white/10 backdrop-blur-xs rounded-2xl p-6 border border-white/20'>
                    <h2 className='text-xl sm:text-2xl lg:text-3xl font-bold text-white mb-2 drop-shadow-lg leading-tight'>
                      {banner.title}
                    </h2>
                    <p className='text-sm sm:text-base lg:text-lg text-white/90 mb-4 drop-shadow-md leading-relaxed line-clamp-2'>
                      {banner.subtitle}
                    </p>
                    {banner.ctaText &&
                      (() => {
                        // Check if CTA link points to the same shop
                        const isSameShop =
                          banner.ctaLink?.startsWith('/shops/') &&
                          banner.ctaLink.replace('/shops/', '') ===
                            currentShopId;

                        // Don't show CTA button if it points to the same shop
                        if (isSameShop) {
                          return null;
                        }

                        return (
                          <Button
                            size='sm'
                            className='bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold px-6 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105'
                            onClick={() => {
                              // Handle CTA link navigation
                              if (banner.ctaLink) {
                                // Check if it's an internal shop link
                                if (banner.ctaLink.startsWith('/shops/')) {
                                  // Different shop - navigate to that shop
                                  router.push(banner.ctaLink);
                                } else {
                                  // External link - open in new tab
                                  window.open(banner.ctaLink, '_blank');
                                }
                              }
                            }}
                          >
                            {banner.ctaText}
                          </Button>
                        );
                      })()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Subtle Navigation Buttons */}
        {banners.length > 1 && (
          <>
            <button
              onClick={prevSlide}
              className='absolute left-3 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 backdrop-blur-sm text-white p-3 rounded-full transition-all duration-300 shadow-lg hover:shadow-xl opacity-80 hover:opacity-100 z-10'
              aria-label='Previous banner'
            >
              <ChevronLeft className='w-5 h-5' />
            </button>
            <button
              onClick={nextSlide}
              className='absolute right-3 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 backdrop-blur-sm text-white p-3 rounded-full transition-all duration-300 shadow-lg hover:shadow-xl opacity-80 hover:opacity-100 z-10'
              aria-label='Next banner'
            >
              <ChevronRight className='w-5 h-5' />
            </button>
          </>
        )}

        {/* Minimalist Dots Indicator */}
        {banners.length > 1 && (
          <div className='absolute top-4 right-4 flex gap-2 z-10'>
            {banners.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                  index === currentSlide
                    ? 'bg-white shadow-md scale-125'
                    : 'bg-white/60 hover:bg-white/80'
                }`}
                aria-label={`Go to banner ${index + 1}`}
              />
            ))}
          </div>
        )}

        {/* Subtle Progress Bar */}
        {banners.length > 1 && (
          <div className='absolute bottom-0 left-0 right-0 h-0.5 bg-white/20 z-10'>
            <div
              className='h-full bg-white/80 transition-all duration-300 ease-out'
              style={{
                width: `${((currentSlide + 1) / banners.length) * 100}%`,
              }}
            />
          </div>
        )}
      </div>
    );
  }
);

BannerCarousel.displayName = 'BannerCarousel';

export function ShopPage({ shopId, locale }: ShopPageProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { theme } = useTheme();
  const { state: cartState } = useCart();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'products' | 'offers' | 'reviews'>(
    'products'
  );
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<
    'newest' | 'price-low' | 'price-high' | 'popular' | 'rating'
  >('newest');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [shopInfoModalOpen, setShopInfoModalOpen] = useState(false);

  // Review filters state
  const [reviewFilters, setReviewFilters] = useState({
    sortBy: 'newest' as const,
    rating: undefined as number | undefined,
  });

  // Ensure component is mounted to avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Use a consistent default during SSR
  const isDark = mounted ? theme === 'dark' : false;

  // API hooks
  const {
    data: shop,
    isLoading: shopLoading,
    error: shopError,
  } = useShop(shopId);

  // Review API hooks
  const {
    data: reviewsData,
    isLoading: reviewsLoading,
    hasNextPage: hasMoreReviews,
    fetchNextPage: fetchMoreReviews,
    isFetchingNextPage: isFetchingMoreReviews,
    refetch: refetchReviews,
  } = useReviews({
    shopId,
    ...reviewFilters,
    limit: 10,
  });

  const { data: reviewStats, isLoading: reviewStatsLoading } =
    useReviewStats(shopId);

  // Review mutations
  const createReviewMutation = useCreateReview();
  const updateReviewMutation = useUpdateReview();
  const deleteReviewMutation = useDeleteReview();
  const markHelpfulMutation = useMarkReviewHelpful();
  const replyToReviewMutation = useReplyToReview();
  const reportReviewMutation = useReportReview();

  // Debug shop data
  // useEffect(() => {
  //   if (shop) {
  //     console.log('🏪 Shop data for logo:', {
  //       id: shop.id,
  //       name: shop.name,
  //       logoUrl: shop.logoUrl,
  //       bannerUrl: shop.bannerUrl,
  //       banners: shop.banners?.length || 0,
  //     });
  //   }
  // }, [shop]);

  const { data: products = [], isLoading: productsLoading } = useShopsProducts({
    shopId,
    search: searchTerm,
    sortBy,
    limit: 50,
  });

  // Mutations
  const followShopMutation = useFollowShop();
  const likeProductMutation = useLikeProduct();
  const shareProductMutation = useShareProduct();
  const playGameMutation = usePlayGame();
  const buyNowMutation = useBuyNow({
    onSuccess: (data: {
      success: boolean;
      productId: string;
      quantity: number;
      product?: Product;
      paymentType: string;
    }) => {
      // Find the product and open payment modal
      const product =
        data.product || products.find(p => p.id === data.productId);
      if (product) {
        setSelectedProduct(product);
        setPaymentModalOpen(true);
      }
    },
  });

  // Get real user data
  const { user } = useAuth();
  const isFollowed = user?.followedShops?.includes(shopId) || false;
  const likedProducts = new Set<string>(user?.likedProducts || []);

  const handleFollowShop = useCallback(() => {
    if (!shop) return;
    const action = isFollowed ? 'unfollow' : 'follow';
    followShopMutation.mutate({ shopId: shop.id, action });
  }, [shop, isFollowed, followShopMutation]);

  const handleShareShop = useCallback(async () => {
    if (!shop) return;

    const url = `${window.location.origin}/shops/${shop.id}`;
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
  }, [shop, shareProductMutation, t]);

  const handleChatWithShop = useCallback(() => {
    if (!shop) return;
    setShopInfoModalOpen(true);
  }, [shop]);

  const handleFilterChange = useCallback(
    (filters: { sortBy: string; rating?: number }) => {
      setReviewFilters(filters as typeof reviewFilters);
    },
    []
  );

  const handleGoBack = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      // Check if there's history to go back to
      if (window.history.length > 1) {
        router.back();
      } else {
        // Fallback to shops page if no history
        router.push('/shops');
      }
    },
    [router]
  );

  // Memoized filtered and sorted products for performance
  const filteredAndSortedProducts = useMemo(() => {
    let filtered = products.filter(product => {
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        return (
          product.name.toLowerCase().includes(search) ||
          product.description.toLowerCase().includes(search) ||
          product.tags?.some((tag: string) =>
            tag.toLowerCase().includes(search)
          )
        );
      }
      return true;
    });

    // Sort products
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'popular':
          return (b.viewsCount || 0) - (a.viewsCount || 0);
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        case 'newest':
        default:
          return (
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
          );
      }
    });

    return filtered;
  }, [products, searchTerm, sortBy]);

  // Real offers data - replace with actual API call
  const offers = useMemo(
    () => [
      // {
      //   id: 'offer-1',
      //   title: 'Buy 2 Get 1 Free',
      //   description: 'On all electronics this month',
      //   discount: 30,
      //   validUntil: Date.now() + 7 * 24 * 60 * 60 * 1000,
      //   code: 'ELEC30',
      // },
      {
        id: 'offer-2',
        title: 'Free Shipping',
        description: 'On orders above 50,000 FCFA',
        discount: 0,
        validUntil: Date.now() + 30 * 24 * 60 * 60 * 1000,
        code: 'FREESHIP',
      },
    ],
    []
  );

  // Use memoized filtered products
  const displayProducts = filteredAndSortedProducts;

  // Flatten reviews data from infinite query (performance optimized)
  const allReviews = useMemo(() => {
    return (
      (reviewsData?.pages as { data: Review[] }[])?.flatMap(
        page => page.data || []
      ) || []
    );
  }, [reviewsData]);

  // Review handlers
  const handleCreateReview = useCallback(
    async (data: { rating: number; comment: string; images: string[] }) => {
      try {
        const result = await createReviewMutation.mutateAsync({
          shopId,
          type: 'SHOP',
          ...data,
        });

        // Force refetch reviews after successful creation
        if (result) {
          // Small delay to ensure backend has processed the review
          setTimeout(() => {
            refetchReviews();
          }, 1000);
        }
      } catch (error) {
        console.error('Error creating review:', error);
      }
    },
    [createReviewMutation, shopId, refetchReviews]
  );

  const handleUpdateReview = useCallback(
    async (
      reviewId: string,
      data: {
        rating: number;
        comment: string;
        images: string[];
      }
    ) => {
      await updateReviewMutation.mutateAsync({ reviewId, data });
    },
    [updateReviewMutation]
  );

  const handleDeleteReview = useCallback(
    async (reviewId: string) => {
      await deleteReviewMutation.mutateAsync(reviewId);
    },
    [deleteReviewMutation]
  );

  const handleMarkHelpful = useCallback(
    async (reviewId: string, helpful: boolean) => {
      await markHelpfulMutation.mutateAsync({ reviewId, helpful });
    },
    [markHelpfulMutation]
  );

  const handleReplyToReview = useCallback(
    async (reviewId: string, comment: string) => {
      await replyToReviewMutation.mutateAsync({ reviewId, comment });
    },
    [replyToReviewMutation]
  );

  const handleReportReview = useCallback(
    async (reviewId: string) => {
      await reportReviewMutation.mutateAsync(reviewId);
    },
    [reportReviewMutation]
  );

  const handleLoadMoreReviews = useCallback(() => {
    if (hasMoreReviews && !isFetchingMoreReviews) {
      fetchMoreReviews();
    }
  }, [hasMoreReviews, isFetchingMoreReviews, fetchMoreReviews]);

  // Check if current user is shop owner
  const isShopOwner = useMemo(() => {
    return user?.id === shop?.ownerId;
  }, [user?.id, shop?.ownerId]);

  if (shopError) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <div className='text-center'>
          <h2 className='text-2xl font-bold text-red-600 mb-4'>
            {t('error.shopNotFound')}
          </h2>
          <p className='text-gray-600 dark:text-gray-400 mb-6'>
            {t('error.shopNotFoundDescription')}
          </p>
          <Button onClick={handleGoBack}>
            <ArrowLeft className='w-4 h-4 mr-2' />
            {t('common.goBack')}
          </Button>
        </div>
      </div>
    );
  }

  if (shopLoading || !shop) {
    return (
      <div className='min-h-screen bg-gray-50 dark:bg-gray-900'>
        {/* Loading skeleton */}
        <div className='animate-pulse'>
          <div className='h-64 bg-gray-300 dark:bg-gray-700 w-full' />
          <div className='max-w-7xl mx-auto px-4 py-8'>
            <div className='h-8 bg-gray-300 dark:bg-gray-700 rounded w-1/3 mb-4' />
            <div className='h-4 bg-gray-300 dark:bg-gray-700 rounded w-2/3 mb-8' />
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className='h-80 bg-gray-300 dark:bg-gray-700 rounded-xl'
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50 dark:bg-gray-900'>
      {/* Header Bar - Enhanced Mobile */}
      <div className='sticky top-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-700'>
        <div className='max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex items-center justify-between'>
          <Button
            variant='ghost'
            size='sm'
            onClick={handleGoBack}
            className='relative z-50 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 p-2 sm:p-3'
            type='button'
          >
            <ArrowLeft className='w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2' />
            <span className='hidden xs:inline'>{t('common.back')}</span>
          </Button>

          {/* Mobile Stats - Only show on mobile */}
          <div className='flex items-center gap-2 sm:hidden'>
            <div className='flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-full px-2 py-1'>
              <Star className='w-3 h-3 text-yellow-500 fill-yellow-500' />
              <span className='text-xs font-semibold'>
                {shop?.rating?.toFixed(1) || '0.0'}
              </span>
            </div>
            <div className='flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-full px-2 py-1'>
              <Users className='w-3 h-3 text-orange-500' />
              <span className='text-xs font-semibold'>
                {(shop?.followersCount || 0).toLocaleString()}
              </span>
            </div>
            <div className='flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-full px-2 py-1'>
              <ShoppingCart className='w-3 h-3 text-green-500' />
              <span className='text-xs font-semibold'>
                {shop?.productsCount || 0}
              </span>
            </div>
          </div>

          {/* Cart and Theme Toggle */}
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
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Shop Header with Enhanced Banners */}
      <div className='relative'>
        {/* Enhanced Banner Carousel - Mobile Optimized */}
        <div className='h-48 xs:h-56 sm:h-64 md:h-72 lg:h-80 xl:h-96 relative overflow-hidden'>
          {shop?.banners && shop.banners.length > 0 ? (
            <BannerCarousel banners={shop.banners} currentShopId={shopId} />
          ) : (
            <>
              <Image
                src={getImageUrl(shop?.bannerUrl || shop?.logoUrl, 'banner')}
                fill
                alt={shop?.name || 'Shop banner'}
                className='w-full h-full object-cover'
                onLoad={() =>
                  console.log('✅ Banner image loaded successfully')
                }
                onError={error =>
                  console.error('❌ Banner image failed to load:', error)
                }
              />
              <div className='absolute inset-0 bg-gradient-to-t from-black/40 via-black/15 to-transparent sm:from-black/70 sm:via-black/30' />
            </>
          )}
        </div>

        {/* Conditional Shop Info Layout */}
        {shop?.banners && shop.banners.length > 0 ? (
          /* Shop Info Below Banners - Mobile Optimized */
          <div className='bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700'>
            <div className='max-w-7xl mx-auto p-3 xs:p-4 sm:p-6'>
              <div className='flex flex-col xs:flex-row items-start gap-3 xs:gap-4 sm:gap-6'>
                {/* Enhanced Shop Logo - Mobile Responsive */}
                <div className='flex-shrink-0 mx-auto xs:mx-0'>
                  <div className='relative group'>
                    <div className='relative w-20 h-20 xs:w-24 xs:h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 lg:w-36 lg:h-36 rounded-2xl xs:rounded-3xl overflow-hidden border-3 xs:border-4 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 shadow-lg xs:shadow-xl group-hover:border-orange-300 dark:group-hover:border-orange-500 group-hover:shadow-2xl transition-all duration-500 transform group-hover:scale-105'>
                      <Image
                        src={getImageUrl(shop?.logoUrl, 'logo')}
                        fill
                        alt={shop?.name || 'Shop logo'}
                        className='absolute inset-0 w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-500'
                        onLoad={() => {
                          if (process.env.NODE_ENV === 'development')
                            console.log('✅ Logo image loaded successfully');
                        }}
                        onError={error => {
                          if (process.env.NODE_ENV === 'development')
                            console.error(
                              '❌ Logo image failed to load:',
                              error
                            );
                        }}
                      />
                    </div>
                    {/* Verified Badge - Mobile Responsive */}
                    {shop?.isVerified && (
                      <div className='absolute -bottom-2 -right-2 xs:-bottom-3 xs:-right-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full p-1.5 xs:p-2.5 border-3 xs:border-4 border-white dark:border-gray-900 shadow-lg xs:shadow-xl group-hover:scale-110 transition-transform duration-300'>
                        <Verified className='w-3 h-3 xs:w-4 xs:h-4 sm:w-5 sm:h-5 text-white' />
                      </div>
                    )}
                  </div>
                </div>

                {/* Shop Details - Mobile Optimized */}
                <div className='flex-1 min-w-0 w-full xs:w-auto'>
                  {/* Shop Name and Follow Button - Mobile Stack */}
                  <div className='flex flex-col xs:flex-row xs:items-center xs:justify-between gap-2 xs:gap-4 mb-2'>
                    <h1 className='text-xl xs:text-2xl sm:text-3xl md:text-4xl font-bold text-center xs:text-left truncate text-gray-900 dark:text-white'>
                      {shop?.name || ''}
                    </h1>
                    {/* Follow Button - Mobile Responsive */}
                    <Button
                      onClick={handleFollowShop}
                      disabled={followShopMutation.isPending}
                      className={`w-full xs:w-auto px-4 xs:px-6 py-2 font-semibold rounded-lg transition-all transform hover:scale-105 shadow-md flex-shrink-0 ${
                        isFollowed
                          ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white hover:from-red-600 hover:to-pink-600 shadow-red-500/30'
                          : 'bg-gradient-to-r from-orange-500 to-red-500 text-white hover:from-orange-600 hover:to-red-600 shadow-orange-500/30'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 mr-2 ${isFollowed ? 'fill-current' : ''}`}
                      />
                      <span className='text-sm xs:text-base'>
                        {isFollowed
                          ? t('marketplace.following')
                          : t('marketplace.follow')}
                      </span>
                    </Button>
                  </div>
                  <p className='text-gray-600 dark:text-gray-300 text-sm xs:text-base sm:text-lg mb-3 xs:mb-4 line-clamp-2 text-center xs:text-left'>
                    {shop?.description || ''}
                  </p>
                  p th{' '}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Shop Info Overlay for No Banners */
          <div className='absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/40 via-black/20 to-transparent p-6 text-white'>
            <div className='max-w-7xl mx-auto'>
              <div className='flex items-start gap-6'>
                {/* Enhanced Shop Logo */}
                <div className='flex-shrink-0'>
                  <div className='relative group'>
                    <div className='relative w-28 h-28 sm:w-36 sm:h-36 rounded-3xl overflow-hidden border-4 border-white/40 backdrop-blur-md bg-white/20 shadow-2xl group-hover:border-white/60 group-hover:shadow-3xl transition-all duration-500 transform group-hover:scale-105'>
                      {/* Temporary test with regular img tag */}
                      <Image
                        src={getImageUrl(shop?.logoUrl, 'logo')}
                        fill
                        alt={shop?.name || 'Shop logo'}
                        className='absolute inset-0 w-full h-full object-contain object-center  group-hover:scale-110 transition-transform duration-500'
                        onLoad={() => {
                          if (process.env.NODE_ENV === 'development')
                            console.log(
                              '✅ Logo image (no banners) loaded successfully'
                            );
                        }}
                        onError={error => {
                          if (process.env.NODE_ENV === 'development')
                            console.error(
                              '❌ Logo image (no banners) failed to load:',
                              error
                            );
                        }}
                      />
                    </div>
                    {/* Verified Badge */}
                    {shop?.isVerified && (
                      <div className='absolute -bottom-2 -right-2 xs:-bottom-3 xs:-right-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full p-1.5 xs:p-2.5 border-3 xs:border-4 border-white shadow-xl group-hover:scale-110 transition-transform duration-300'>
                        <Verified className='w-3 h-3 xs:w-5 xs:h-5 text-white' />
                      </div>
                    )}
                    {/* Logo Glow Effect */}
                    <div className='absolute inset-0 rounded-3xl bg-gradient-to-br from-white/20 to-transparent pointer-events-none' />
                  </div>
                </div>

                {/* Shop Details */}
                <div className='flex-1 min-w-0'>
                  <div className='flex items-center justify-between gap-4 mb-2'>
                    <h1 className='text-3xl sm:text-4xl font-bold truncate drop-shadow-lg'>
                      {shop?.name || ''}
                    </h1>
                    {/* Follow Button - Top Level */}
                    <Button
                      onClick={handleFollowShop}
                      disabled={followShopMutation.isPending}
                      className={`px-6 py-2 font-semibold rounded-xl transition-all transform hover:scale-105 shadow-lg flex-shrink-0 ${
                        isFollowed
                          ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white hover:from-red-600 hover:to-pink-600 shadow-red-500/30'
                          : 'bg-gradient-to-r from-orange-500 to-red-500 text-white hover:from-orange-600 hover:to-red-600 shadow-orange-500/30'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 mr-2 ${isFollowed ? 'fill-current' : ''}`}
                      />
                      {isFollowed
                        ? t('marketplace.following')
                        : t('marketplace.follow')}
                    </Button>
                  </div>

                  <p className='text-white/90 text-lg mb-4 line-clamp-2 drop-shadow-md'>
                    {shop?.description || ''}
                  </p>

                  {/* Stats and Action Buttons - Desktop only */}
                  <div className='hidden sm:flex flex-wrap items-center justify-between gap-4'>
                    <div className='flex flex-wrap items-center gap-6 text-sm'>
                      <div className='flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1'>
                        <Star className='w-4 h-4 text-yellow-400 fill-yellow-400' />
                        <span className='font-bold text-white'>
                          {shop?.rating?.toFixed(1) || '0.0'}
                        </span>
                        <span className='text-white/80'>
                          ({(shop?.reviewsCount || 0).toLocaleString()})
                        </span>
                      </div>
                      <div className='flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1'>
                        <Users className='w-4 h-4 text-orange-400' />
                        <span className='font-semibold text-white'>
                          {(shop?.followersCount || 0).toLocaleString()}
                        </span>
                        <span className='text-white/80'>
                          {t('marketplace.followers')}
                        </span>
                      </div>
                      <div className='flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1'>
                        <ShoppingCart className='w-4 h-4 text-green-400' />
                        <span className='font-semibold text-white'>
                          {shop?.productsCount || 0}
                        </span>
                        <span className='text-white/80'>
                          {t('marketplace.products')}
                        </span>
                      </div>
                    </div>

                    {/* Chat and Share Buttons - Desktop only */}
                    <div className='hidden sm:flex items-center gap-3 flex-shrink-0'>
                      <Button
                        onClick={handleChatWithShop}
                        variant='secondary'
                        size='sm'
                        className='bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white border border-white/30 rounded-xl transition-all transform hover:scale-105'
                      >
                        <MessageCircle className='w-4 h-4 mr-2' />
                        {t('marketplace.chat')}
                      </Button>

                      <Button
                        onClick={handleShareShop}
                        variant='secondary'
                        size='sm'
                        className='bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white border border-white/30 rounded-xl transition-all transform hover:scale-105'
                      >
                        <Share2 className='w-4 h-4 mr-2' />
                        {t('marketplace.share')}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Content - Mobile Optimized */}
      <div className='max-w-7xl mx-auto px-3 xs:px-4 py-3 xs:py-4 sm:py-8'>
        {/* Tabs Navigation - Mobile Responsive */}
        <div className='border-b border-gray-200 dark:border-gray-700 mb-3 xs:mb-4 sm:mb-8'>
          <nav
            className='flex space-x-2 xs:space-x-4 sm:space-x-8 overflow-x-auto scrollbar-hide'
            aria-label='Tabs'
          >
            {[
              {
                id: 'products',
                name: t('marketplace.products'),
                icon: ShoppingCart,
              },
              { id: 'offers', name: t('marketplace.offers'), icon: Star },
              {
                id: 'reviews',
                name: t('marketplace.reviews'),
                icon: MessageCircle,
              },
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`flex items-center gap-1 xs:gap-2 py-3 xs:py-4 px-2 xs:px-3 sm:px-4 border-b-2 font-medium text-xs xs:text-sm whitespace-nowrap transition-colors ${
                    activeTab === tab.id
                      ? 'border-orange-500 text-orange-600 dark:text-orange-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 hover:border-gray-300'
                  }`}
                >
                  <Icon className='w-3 h-3 xs:w-4 xs:h-4 flex-shrink-0' />
                  <span className='hidden xs:inline'>{tab.name}</span>
                  <span className='xs:hidden'>
                    {tab.id === 'products' && 'Products'}
                    {tab.id === 'offers' && 'Offers'}
                    {tab.id === 'reviews' && 'Reviews'}
                  </span>
                  {tab.id === 'products' && (
                    <span className='bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 py-0.5 xs:py-1 px-1 xs:px-2 rounded-full text-xs flex-shrink-0'>
                      {products.length}
                    </span>
                  )}
                  {tab.id === 'offers' && (
                    <span className='bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 py-0.5 xs:py-1 px-1 xs:px-2 rounded-full text-xs flex-shrink-0'>
                      {offers.length}
                    </span>
                  )}
                  {tab.id === 'reviews' && (
                    <span className='bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 py-0.5 xs:py-1 px-1 xs:px-2 rounded-full text-xs flex-shrink-0'>
                      {reviewStats?.totalReviews || 0}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'products' && (
          <div id='products-section'>
            {/* <div className='bg-white dark:bg-gray-800 rounded-xl p-4 mb-6 border border-gray-200 dark:border-gray-700 shadow-sm'> */}
            {/* <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'> */}

            {/* <div className='flex items-center gap-4 text-sm'>
                  <div className='flex items-center gap-2 bg-yellow-50 dark:bg-yellow-900/20 rounded-full px-3 py-1 border border-yellow-200 dark:border-yellow-800'>
                    <Star className='w-4 h-4 text-yellow-500 fill-yellow-500' />
                    <span className='font-bold text-gray-900 dark:text-white'>
                      {shop?.rating?.toFixed(1) || '0.0'}
                    </span>
                    <span className='text-gray-600 dark:text-gray-300'>
                      ({(shop?.reviewsCount || 0).toLocaleString()})
                    </span>
                  </div>
                </div> */}

            {/* Action Buttons */}
            <div className='sm:hidden flex items-center gap-3'>
              <Button
                onClick={handleChatWithShop}
                variant='outline'
                size='sm'
                className='px-2 py-0'
              >
                <MessageCircle className='w-4 h-4 mr-2' />
                {t('marketplace.chat')}
              </Button>
              <Button
                onClick={handleShareShop}
                variant='outline'
                size='sm'
                className='px-2 py-0'
              >
                <Share2 className='w-4 h-4 mr-2' />
                {t('marketplace.share')}
              </Button>
            </div>
            {/* </div> */}
            {/* </div> */}

            {/* Products Header */}
            <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6'>
              <h2 className='text-2xl font-bold text-gray-900 dark:text-white'>
                {t('marketplace.shopProducts')}
              </h2>

              {/* Search and Filters */}
              <div className='flex flex-wrap items-center gap-2 sm:gap-4 w-full sm:w-auto'>
                {/* Search */}
                <div className='relative w-full sm:w-64'>
                  <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4' />
                  <Input
                    type='text'
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder={t('marketplace.searchProducts')}
                    className='w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent'
                  />
                </div>

                {/* Sort (ShadCN Select) */}
                <Select
                  value={sortBy}
                  onValueChange={value => setSortBy(value as typeof sortBy)}
                >
                  <SelectTrigger className='hidden sm:flex w-full sm:w-56 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500'>
                    <SelectValue placeholder={t('marketplace.sortBy.newest')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='newest'>
                      {t('marketplace.sortBy.newest')}
                    </SelectItem>
                    <SelectItem value='popular'>
                      {t('marketplace.sortBy.popular')}
                    </SelectItem>
                    <SelectItem value='price-low'>
                      {t('marketplace.sortBy.priceLow')}
                    </SelectItem>
                    <SelectItem value='price-high'>
                      {t('marketplace.sortBy.priceHigh')}
                    </SelectItem>
                    <SelectItem value='rating'>
                      {t('marketplace.sortBy.rating')}
                    </SelectItem>
                  </SelectContent>
                </Select>

                {/* View Mode */}
                <div className='hidden sm:flex rounded-lg border border-gray-300 dark:border-gray-600 w-full sm:w-auto'>
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 ${
                      viewMode === 'grid'
                        ? 'bg-orange-500 text-white'
                        : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                    }`}
                  >
                    <Grid className='w-4 h-4' />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 ${
                      viewMode === 'list'
                        ? 'bg-orange-500 text-white'
                        : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                    }`}
                  >
                    <List className='w-4 h-4' />
                  </button>
                </div>
              </div>
            </div>

            {/* Products Grid / Horizontal Scroll on Mobile */}
            {productsLoading ? (
              <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'>
                {[...Array(8)].map((_, i) => (
                  <div key={i} className='animate-pulse'>
                    <div className='h-80 bg-gray-300 dark:bg-gray-700 rounded-xl mb-4' />
                    <div className='h-4 bg-gray-300 dark:bg-gray-700 rounded w-3/4 mb-2' />
                    <div className='h-4 bg-gray-300 dark:bg-gray-700 rounded w-1/2' />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className='text-center py-12'>
                <ShoppingCart className='w-16 h-16 text-gray-400 mx-auto mb-4' />
                <h3 className='text-xl font-semibold text-gray-900 dark:text-white mb-2'>
                  {t('marketplace.noProductsFound')}
                </h3>
                <p className='text-gray-600 dark:text-gray-400'>
                  {searchTerm
                    ? t('marketplace.noProductsMatchSearch')
                    : t('marketplace.shopHasNoProducts')}
                </p>
              </div>
            ) : (
              <div>
                {/* Mobile: horizontal scroll */}
                <div className='-mx-4 px-4 sm:hidden'>
                  <div className='flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-hide'>
                    {(displayProducts.length > 0
                      ? displayProducts
                      : products
                    ).map(product => (
                      <div key={product.id} className='min-w-[75%] snap-start'>
                        <ProductCard
                          product={product}
                          locale={locale}
                          onLikeProduct={async productId => {
                            likeProductMutation.mutate({
                              productId,
                              action: 'like',
                            });
                          }}
                          onPlayGame={productId => {
                            playGameMutation.mutate({ productId });
                          }}
                          onBuyNow={productId => {
                            buyNowMutation.mutate({ productId });
                          }}
                          onShare={async productId => {
                            shareProductMutation.mutate({
                              productId,
                              method: 'native',
                            });
                          }}
                          likedProducts={likedProducts}
                          followedShops={new Set()}
                          showBuyNow={true}
                          className='h-full'
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tablet and up: grid */}
                <div
                  className={`hidden sm:grid gap-6 ${
                    viewMode === 'grid'
                      ? 'grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                      : 'grid-cols-1'
                  }`}
                >
                  {(displayProducts.length > 0
                    ? displayProducts
                    : products
                  ).map(product => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      locale={locale}
                      onLikeProduct={async productId => {
                        likeProductMutation.mutate({
                          productId,
                          action: 'like',
                        });
                      }}
                      onPlayGame={productId => {
                        playGameMutation.mutate({ productId });
                      }}
                      onBuyNow={productId => {
                        buyNowMutation.mutate({ productId });
                      }}
                      onShare={async productId => {
                        shareProductMutation.mutate({
                          productId,
                          method: 'native',
                        });
                      }}
                      likedProducts={likedProducts}
                      followedShops={new Set()}
                      showBuyNow={true}
                      className={
                        viewMode === 'list' ? 'flex flex-row h-48' : 'h-full'
                      }
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'offers' && (
          <div>
            <h2 className='text-2xl font-bold text-gray-900 dark:text-white mb-6'>
              {t('marketplace.specialOffers')}
            </h2>

            <div className='grid gap-6 md:grid-cols-2'>
              {offers.map(offer => (
                <div
                  key={offer.id}
                  className='bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm'
                >
                  <div className='flex items-start justify-between mb-4'>
                    <div>
                      <h3 className='text-xl font-bold text-gray-900 dark:text-white mb-2'>
                        {offer.title}
                      </h3>
                      <p className='text-gray-600 dark:text-gray-400'>
                        {offer.description}
                      </p>
                    </div>
                    {offer.discount > 0 && (
                      <div className='bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-400 px-3 py-1 rounded-full text-sm font-bold'>
                        -{offer.discount}%
                      </div>
                    )}
                  </div>

                  <div className='flex items-center justify-between'>
                    <div className='text-sm text-gray-500 dark:text-gray-400'>
                      {t('marketplace.validUntil')}:{' '}
                      {new Date(offer.validUntil).toLocaleDateString()}
                    </div>
                    <div className='bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-lg font-mono text-sm'>
                      {offer.code}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'reviews' && (
          <ReviewList
            shopId={shopId}
            reviews={allReviews}
            stats={reviewStats}
            isLoading={reviewsLoading || reviewStatsLoading}
            hasMore={hasMoreReviews}
            onLoadMore={handleLoadMoreReviews}
            onCreateReview={handleCreateReview}
            onUpdateReview={handleUpdateReview}
            onDeleteReview={handleDeleteReview}
            onLikeReview={handleMarkHelpful}
            onReplyToReview={handleReplyToReview}
            onReportReview={handleReportReview}
            onFilterChange={handleFilterChange}
            canCreateReview={!!user && !isShopOwner}
            isShopOwner={isShopOwner}
          />
        )}
      </div>

      {/* Payment Modal for Buy Now */}
      {paymentModalOpen && selectedProduct && (
        <MarketplacePaymentModal
          isOpen={paymentModalOpen}
          onClose={() => {
            setPaymentModalOpen(false);
            setSelectedProduct(null);
          }}
          product={selectedProduct}
          onPaymentSuccess={() => {
            setPaymentModalOpen(false);
            setSelectedProduct(null);
            toast.success('Purchase successful!');
          }}
        />
      )}

      {/* Shop Info Modal */}
      <ShopInfoModal
        shop={
          shop as Shop & {
            contactPhone?: string;
            contactEmail?: string;
            website?: string;
          }
        }
        isOpen={shopInfoModalOpen}
        onClose={() => setShopInfoModalOpen(false)}
      />

      {/* Footer - Hidden on mobile for marketplace pages */}
      <div className='hidden sm:block'>
        <Footer isDark={isDark} />
      </div>
    </div>
  );
}

export default ShopPage;
