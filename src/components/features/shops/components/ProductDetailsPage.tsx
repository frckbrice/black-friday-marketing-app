'use client';

import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { Footer } from '../../../globals/footer';
import OptimizedImage from '../../../performance/OptimizedImage';
import EnhancedImageZoom from '../../../ui/enhanced-image-zoom';

// Review interface for mock data
interface Review {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  rating: number;
  comment: string;
  createdAt: number;
  updatedAt: number;
  isVerified: boolean;
  likes: number;
  productId: string;
}

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flag,
  Heart,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Shield,
  ShoppingCart,
  Star,
  Store,
  ThumbsUp,
  TrendingUp,
  Truck,
  Users,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

// Import API hooks
import { formatCurrency } from '../../../../lib/utils/currency';
// import { ProductCard } from '../../games/components/ProductCard';
// Import PaymentModal directly
import { PaymentModal } from '../../games/components/PaymentModal';

import {
  useBuyNow,
  useLikeProduct,
  usePlayGame,
  useShareProduct,
} from '../../shops/api/mutations';
import { useProduct, useShopsProducts } from '../../shops/api/queries';

interface ProductDetailsPageProps {
  productId: string;
  locale: string;
}

interface ZoomState {
  isZoomed: boolean;
  scale: number;
  position: { x: number; y: number };
}

export function ProductDetailsPage({
  productId,
  locale,
}: ProductDetailsPageProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { addItem, state: cartState } = useCart();
  const { theme } = useTheme();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    'description' | 'specifications' | 'reviews'
  >('description');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [zoomState, setZoomState] = useState<ZoomState>({
    isZoomed: false,
    scale: 1,
    position: { x: 0, y: 0 },
  });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentType, setPaymentType] = useState<'lottery' | 'purchase'>(
    'lottery'
  );
  const [selectedRelatedProduct, setSelectedRelatedProduct] =
    useState<any>(null);
  const mockReviews: Review[] = [];

  // API hooks
  const {
    data: product,
    isLoading: productLoading,
    error: productError,
  } = useProduct(productId);
  const { data: relatedProducts = [] } = useShopsProducts({
    category: product?.category,
    limit: 8,
  });

  // Mutations
  const likeProductMutation = useLikeProduct();
  const shareProductMutation = useShareProduct();
  const playGameMutation = usePlayGame();
  const buyNowMutation = useBuyNow();

  // Mock data
  const isLiked = false; // TODO: Get from user preferences
  const sizes = ['S', 'M', 'L', 'XL']; // TODO: Get from product data

  // Check if product is in fashion/clothing category
  const isFashionCategory = product?.category
    ? [
        'fashion',
        'clothing',
        'apparel',
        'shoes',
        'sneakers',
        'mode',
        'vêtements',
        'chaussures',
      ].some(cat => product.category.toLowerCase().includes(cat))
    : false;

  const handlePreviousImage = useCallback(() => {
    if (!product) return;
    setCurrentImageIndex(prev =>
      prev === 0 ? product.images.length - 1 : prev - 1
    );
  }, [product]);

  const handleNextImage = useCallback(() => {
    if (!product) return;
    setCurrentImageIndex(prev =>
      prev === product.images.length - 1 ? 0 : prev + 1
    );
  }, [product]);

  // Zoom handlers
  const handleZoomIn = useCallback(() => {
    setZoomState(prev => ({
      ...prev,
      isZoomed: true,
      scale: Math.min(prev.scale * 1.5, 3),
    }));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoomState(prev => ({
      ...prev,
      isZoomed: false,
      scale: 1,
      position: { x: 0, y: 0 },
    }));
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!zoomState.isZoomed) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      setZoomState(prev => ({
        ...prev,
        position: { x, y },
      }));
    },
    [zoomState.isZoomed]
  );

  const handleMouseLeave = useCallback(() => {
    if (zoomState.isZoomed) {
      setZoomState(prev => ({
        ...prev,
        position: { x: 50, y: 50 },
      }));
    }
  }, [zoomState.isZoomed]);

  const handleLike = useCallback(() => {
    if (!product) return;
    const action = isLiked ? 'unlike' : 'like';
    likeProductMutation.mutate({ productId: product.id, action });
  }, [product, isLiked, likeProductMutation]);

  const handleShare = useCallback(async () => {
    if (!product) return;

    const url = `${window.location.origin}/products/${product.id}`;
    const shareData = {
      title: product.name,
      text: product.description,
      url: url,
    };

    try {
      if (navigator.share && navigator.canShare?.(shareData)) {
        await navigator.share(shareData);
        shareProductMutation.mutate({
          productId: product.id,
          method: 'native',
        });
      } else {
        await navigator.clipboard.writeText(url);
        shareProductMutation.mutate({
          productId: product.id,
          method: 'clipboard',
        });
        toast.success(t('common.linkCopied'));
      }
    } catch (error) {
      console.error('Share failed:', error);
    }
  }, [product, shareProductMutation, t]);

  const handlePlayGame = useCallback(() => {
    if (!product) return;
    if (!user) {
      toast.error(t('auth.loginRequired'));
      router.push('/auth/login');
      return;
    }
    if (!product.isLotteryEnabled) {
      toast.error(t('product.lotteryNotEnabled'));
      return;
    }

    setPaymentType('lottery');
    setShowPaymentModal(true);
  }, [product, user, t, router]);

  const handleBuyNow = useCallback(() => {
    if (!product) {
      toast.error(t('product.productNotFound'));
      return;
    }

    if (!user) {
      toast.error(t('auth.loginRequired'));
      router.push('/auth/login');
      return;
    }

    if (isFashionCategory && sizes.length > 0 && !selectedSize) {
      toast.error(t('product.selectSize'));
      return;
    }

    if (product.status === 'OUT_OF_STOCK') {
      toast.error(t('product.outOfStock'));
      return;
    }

    if (quantity <= 0) {
      toast.error(t('product.selectQuantity'));
      return;
    }

    if (product.stockQuantity && quantity > product.stockQuantity) {
      toast.error(
        t('product.insufficientStock', { available: product.stockQuantity })
      );
      return;
    }

    // Clear any previous related product selection
    setSelectedRelatedProduct(null);
    setPaymentType('purchase');
    setShowPaymentModal(true);
  }, [
    product,
    selectedSize,
    sizes.length,
    quantity,
    user,
    t,
    router,
    isFashionCategory,
  ]);

  const handleRelatedProductClick = useCallback(
    (relatedProduct: any) => {
      // Navigate to the related product's details page
      router.push(`/${locale}/products/${relatedProduct.id}`);
    },
    [router, locale]
  );

  const handleRelatedProductBuyNow = useCallback(
    (relatedProduct: any, e: React.MouseEvent) => {
      e.stopPropagation(); // Prevent card click navigation

      if (!user) {
        toast.error(t('auth.loginRequired'));
        router.push(`/${locale}/auth/login`);
        return;
      }
      if (relatedProduct.status === 'OUT_OF_STOCK') {
        toast.error(t('product.outOfStock'));
        return;
      }

      setSelectedRelatedProduct(relatedProduct);
      setPaymentType('purchase');
      setShowPaymentModal(true);
    },
    [user, t, router, locale]
  );

  if (productError) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <div className='text-center'>
          <h2 className='text-2xl font-bold text-red-600 mb-4'>
            {t('error.productNotFound')}
          </h2>
          <p className='text-gray-600 dark:text-gray-400 mb-6'>
            {t('error.productNotFoundDescription')}
          </p>
          <Button onClick={() => router.back()}>
            <ArrowLeft className='w-4 h-4 mr-2' />
            {t('common.goBack')}
          </Button>
        </div>
      </div>
    );
  }

  if (productLoading || !product) {
    return (
      <div className='min-h-screen bg-gray-50 dark:bg-gray-900'>
        <div className='animate-pulse max-w-7xl mx-auto px-4 py-8'>
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8'>
            <div className='h-96 bg-gray-300 dark:bg-gray-700 rounded-xl' />
            <div className='space-y-4'>
              <div className='h-8 bg-gray-300 dark:bg-gray-700 rounded w-3/4' />
              <div className='h-6 bg-gray-300 dark:bg-gray-700 rounded w-1/2' />
              <div className='h-20 bg-gray-300 dark:bg-gray-700 rounded' />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const hasDiscount =
    product.originalPrice && product.originalPrice > product.price;
  const discountPercentage = hasDiscount
    ? Math.round(
        ((product.originalPrice! - product.price) / product.originalPrice!) *
          100
      )
    : 0;

  const filteredRelatedProducts = relatedProducts
    .filter(p => p.id !== product.id)
    .slice(0, 4);
  const averageRating =
    mockReviews.length > 0
      ? mockReviews.reduce(
          (acc: number, review: Review) => acc + review.rating,
          0
        ) / mockReviews.length
      : 0;

  return (
    <div className='min-h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-gray-950'>
      {/* Header - Mobile Optimized */}
      <div className='sticky top-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border-b border-gray-200 dark:border-gray-800 shadow-sm'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex items-center justify-between'>
          <Button
            variant='ghost'
            size='sm'
            onClick={() => router.back()}
            className='flex items-center gap-1 sm:gap-2 text-sm sm:text-base px-2 sm:px-3'
          >
            <ArrowLeft className='w-4 h-4 sm:w-5 sm:h-5' />
            <span className='hidden sm:inline'>{t('common.back')}</span>
          </Button>

          <div className='flex items-center gap-1 sm:gap-2'>
            <ThemeToggle />
            <Button
              variant='ghost'
              size='sm'
              onClick={() => router.push(`/${locale}/cart`)}
              className='p-2 relative'
              aria-label={`${t('common.cart')} - ${cartState.itemCount} items`}
            >
              <ShoppingCart className='w-4 h-4 sm:w-5 sm:h-5' />
              {cartState.itemCount > 0 && (
                <span className='absolute -top-0.5 -right-0.5 bg-orange-600 text-white text-xs rounded-full w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center font-semibold text-[10px] sm:text-xs'>
                  {cartState.itemCount > 9 ? '9+' : cartState.itemCount}
                </span>
              )}
            </Button>
            <Button
              variant='ghost'
              size='sm'
              onClick={handleLike}
              className={`p-2 ${isLiked ? 'text-red-500' : ''}`}
              aria-label={t('common.like')}
            >
              <Heart
                className={`w-4 h-4 sm:w-5 sm:h-5 ${isLiked ? 'fill-current' : ''}`}
              />
            </Button>
            <Button
              variant='ghost'
              size='sm'
              onClick={handleShare}
              className='p-2'
              aria-label={t('common.share')}
            >
              <Share2 className='w-4 h-4 sm:w-5 sm:h-5' />
            </Button>
          </div>
        </div>
      </div>

      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8'>
        {/* Product Details */}
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-12 mb-8 sm:mb-10 lg:mb-12'>
          {/* Images */}
          <div className='space-y-4 sm:space-y-6'>
            {/* Main Image */}
            <div className='relative aspect-square bg-white dark:bg-gray-800 rounded-2xl sm:rounded-3xl overflow-hidden w-full max-w-lg mx-auto lg:max-w-none lg:mx-0 shadow-xl ring-1 ring-gray-200 dark:ring-gray-700'>
              {/* Zoom Controls */}
              <div className='absolute top-2 right-2 md:top-4 md:right-4 z-10 flex space-x-1 md:space-x-2'>
                <button
                  onClick={handleZoomIn}
                  className='p-1.5 md:p-2 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg shadow-lg hover:bg-white dark:hover:bg-gray-800 transition-colors'
                  title={t('product.zoomIn')}
                >
                  <ZoomIn className='w-3 h-3 md:w-4 md:h-4 text-gray-600 dark:text-gray-300' />
                </button>
                <button
                  onClick={handleZoomOut}
                  className='p-1.5 md:p-2 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg shadow-lg hover:bg-white dark:hover:bg-gray-800 transition-colors'
                  title={t('product.zoomOut')}
                >
                  <ZoomOut className='w-3 h-3 md:w-4 md:h-4 text-gray-600 dark:text-gray-300' />
                </button>
              </div>

              {/* Image Container */}
              <div
                className='relative w-full h-full bg-white/70 dark:bg-gray-700 rounded-2xl overflow-hidden cursor-zoom-in'
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
              >
                <div
                  className={`w-full h-full transition-transform duration-200 ${
                    zoomState.isZoomed ? 'cursor-move' : 'cursor-zoom-in'
                  }`}
                  style={{
                    transform: zoomState.isZoomed
                      ? `scale(${zoomState.scale}) translate(${zoomState.position.x - 50}%, ${zoomState.position.y - 50}%)`
                      : 'scale(1) translate(0, 0)',
                  }}
                >
                  {product.images && product.images.length > 0 ? (
                    <EnhancedImageZoom
                      src={`${product.images[currentImageIndex] || product.images[0]}`}
                      alt={product.name || 'Product Image'}
                      fill
                      className='object-cover w-full h-full transition-transform duration-300 group-hover:scale-105'
                      sizes='(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'
                      priority={!!product.isAvailable}
                    />
                  ) : (
                    <div className='w-full h-full flex items-center justify-center bg-gray-200 dark:bg-gray-700'>
                      <div className='text-gray-500 dark:text-gray-400 text-center'>
                        <div className='text-4xl mb-2'>📷</div>
                        <div className='text-sm'>
                          {t('product.noImageAvailable')}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Navigation Arrows */}
              {product.images.length > 1 && (
                <>
                  <button
                    onClick={handlePreviousImage}
                    className='absolute left-2 md:left-4 top-1/2 -translate-y-1/2 w-8 h-8 md:w-10 md:h-10 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white dark:hover:bg-gray-800 transition-all z-20 shadow-lg'
                  >
                    <ChevronLeft className='w-4 h-4 md:w-5 md:h-5' />
                  </button>
                  <button
                    onClick={handleNextImage}
                    className='absolute right-2 md:right-4 top-1/2 -translate-y-1/2 w-8 h-8 md:w-10 md:h-10 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white dark:hover:bg-gray-800 transition-all z-20 shadow-lg'
                  >
                    <ChevronRight className='w-4 h-4 md:w-5 md:h-5' />
                  </button>
                </>
              )}

              {/* Badges */}
              <div className='absolute top-2 left-2 md:top-4 md:left-4 flex flex-col gap-1 md:gap-2 z-10'>
                {product.isNew && (
                  <span className='bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full'>
                    {t('marketplace.new')}
                  </span>
                )}
                {hasDiscount && (
                  <span className='bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full'>
                    -{discountPercentage}%
                  </span>
                )}
                {product.isFeatured && (
                  <span className='bg-amber-600 text-white text-xs font-bold px-3 py-1 rounded-full'>
                    {t('marketplace.featured')}
                  </span>
                )}
              </div>
            </div>

            {/* Thumbnail Images */}
            {product.images.length > 1 && (
              <div className='grid grid-cols-4 md:grid-cols-4 gap-2 md:gap-3 max-w-lg mx-auto lg:max-w-none lg:mx-0'>
                {product.images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                      index === currentImageIndex
                        ? 'border-orange-500'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <OptimizedImage
                      src={image}
                      alt={`${product.name} ${index + 1}`}
                      width={200}
                      height={200}
                      className='w-full h-full object-cover'
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info - Compact Layout */}
          <div className='space-y-4 sm:space-y-5'>
            {/* Title and Rating */}
            <div>
              {product.shop ? (
                <Link
                  href={`/shops/${product.shop.id}`}
                  className='text-xs sm:text-sm text-orange-700 dark:text-orange-500 hover:underline mb-2 block'
                >
                  {t('marketplace.visitShop')} - {product.shop.name}
                </Link>
              ) : (
                <div className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-2'>
                  {t('marketplace.shopInformationUnavailable')}
                </div>
              )}
              <h1 className='text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-3 sm:mb-4 leading-tight tracking-tight'>
                {product.name}
              </h1>
              <div className='flex items-center gap-4 mb-4'>
                <div className='flex items-center gap-2'>
                  <div className='flex items-center'>
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < Math.floor(averageRating)
                            ? 'text-amber-500 fill-current'
                            : 'text-gray-300 dark:text-gray-600'
                        }`}
                      />
                    ))}
                  </div>
                  <span className='text-sm text-gray-600 dark:text-gray-400'>
                    {averageRating.toFixed(1)} ({mockReviews.length}{' '}
                    {t('common.reviews')})
                  </span>
                </div>
                <div className='flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400'>
                  <Eye className='w-4 h-4' />
                  {product.reviewsCount} {t('marketplace.reviews')}
                </div>
              </div>
            </div>

            {/* Price - Compact Modern Styling */}
            <div className='flex flex-wrap items-baseline gap-2 sm:gap-3 py-3 sm:py-4 px-4 sm:px-6 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm'>
              {hasDiscount && (
                <span className='text-sm sm:text-lg text-gray-500 dark:text-gray-400 line-through'>
                  {formatCurrency(product.originalPrice!, product.currency)}
                </span>
              )}
              <span className='text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-br from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent'>
                {formatCurrency(product.price, product.currency)}
              </span>
              {product.isLotteryEnabled && product.lotteryPrice && (
                <button
                  onClick={handlePlayGame}
                  disabled={product.status === 'OUT_OF_STOCK'}
                  className='ml-2 sm:ml-4 flex items-center text-orange-700 dark:text-orange-500 hover:text-orange-800 dark:hover:text-orange-400 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed'
                >
                  <Play className='w-3 h-3 sm:w-4 sm:h-4 mr-1' />
                  <span className='text-xs sm:text-sm underline'>
                    {t('marketplace.playFor')}{' '}
                    {formatCurrency(product.lotteryPrice, product.currency)}
                  </span>
                </button>
              )}
            </div>

            {/* Size Selection - Only for Fashion/Clothing Categories */}
            {isFashionCategory && sizes.length > 0 && (
              <div>
                <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-3'>
                  {t('product.selectSize')}
                </h3>
                <div className='flex gap-3'>
                  {sizes.map(size => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`w-12 h-12 rounded-lg border-2 font-semibold transition-all ${
                        selectedSize === size
                          ? 'border-orange-600 bg-orange-600 text-white'
                          : 'border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white hover:border-gray-400 dark:hover:border-gray-500'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div>
              <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-3'>
                {t('product.quantity')}
              </h3>
              <div className='flex items-center gap-3'>
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className='w-10 h-10 rounded-lg border border-gray-300 dark:border-gray-600 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700'
                >
                  <Minus className='w-4 h-4' />
                </button>
                <span className='w-16 text-center text-lg font-semibold text-gray-900 dark:text-white'>
                  {quantity}
                </span>
                <button
                  onClick={() =>
                    setQuantity(
                      Math.min(product.stockQuantity || 0, quantity + 1)
                    )
                  }
                  className='w-10 h-10 rounded-lg border border-gray-300 dark:border-gray-600 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700'
                >
                  <Plus className='w-4 h-4' />
                </button>
              </div>
            </div>

            {/* Stock Status */}
            <div className='flex items-center gap-2'>
              {product.stockQuantity && product.stockQuantity > 10 ? (
                <CheckCircle className='w-5 h-5 text-green-600' />
              ) : product.stockQuantity && product.stockQuantity > 0 ? (
                <CheckCircle className='w-5 h-5 text-amber-600' />
              ) : (
                <CheckCircle className='w-5 h-5 text-red-600' />
              )}
              <span
                className={`text-sm font-medium ${
                  product.stockQuantity && product.stockQuantity > 10
                    ? 'text-green-700 dark:text-green-500'
                    : product.stockQuantity && product.stockQuantity > 0
                      ? 'text-amber-700 dark:text-amber-500'
                      : 'text-red-700 dark:text-red-500'
                }`}
              >
                {product.stockQuantity && product.stockQuantity > 10
                  ? t('product.inStock')
                  : product.stockQuantity && product.stockQuantity > 0
                    ? t('product.lowStock', { count: product.stockQuantity })
                    : t('product.outOfStock')}
              </span>
            </div>

            {/* Action Buttons - Mobile Optimized with 44px minimum touch targets */}
            <div className='space-y-3 sm:space-y-4'>
              {/* Play Now Button - Only show if lottery is enabled */}
              {product.isLotteryEnabled && (
                <div>
                  <Button
                    onClick={handlePlayGame}
                    disabled={product.status === 'OUT_OF_STOCK'}
                    className='w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 disabled:from-gray-400 disabled:to-gray-500 text-white font-semibold py-3 sm:py-4 text-base sm:text-lg min-h-[44px] transition-all'
                    aria-label={t('marketplace.playNow')}
                  >
                    <Play className='w-4 h-4 sm:w-5 sm:h-5 mr-2' />
                    {product.status === 'OUT_OF_STOCK'
                      ? t('marketplace.outOfStock')
                      : t('marketplace.playNow')}
                  </Button>
                </div>
              )}

              {/* Action Buttons - Compact Layout */}
              <div className='space-y-2.5 sm:space-y-3'>
                <Button
                  onClick={() => {
                    if (!user) {
                      toast.error(t('auth.loginRequired'));
                      router.push('/auth/login');
                      return;
                    }

                    if (
                      isFashionCategory &&
                      sizes.length > 0 &&
                      !selectedSize
                    ) {
                      toast.error(t('product.selectSize'));
                      return;
                    }

                    if (product.status === 'OUT_OF_STOCK') {
                      toast.error(t('product.outOfStock'));
                      return;
                    }

                    if (quantity <= 0) {
                      toast.error(t('product.selectQuantity'));
                      return;
                    }

                    // Add to cart with proper error handling
                    try {
                      addItem({
                        productId: product.id,
                        productName: product.name,
                        productImage:
                          product.images?.[0] || '/placeholder-product.jpg',
                        price: product.price,
                        quantity: quantity,
                        size: selectedSize || '',
                        shopId: product.shop?.id || product.id, // Fallback to product id
                        shopName:
                          product.shop?.name || t('marketplace.unknownShop'),
                      });

                      // Show success toast with view cart action
                      toast.success(t('marketplace.addedToCart'), {
                        action: {
                          label: t('marketplace.viewCart'),
                          onClick: () => router.push(`/${locale}/cart`),
                        },
                      });
                    } catch (error) {
                      console.error('Failed to add item to cart:', error);
                      toast.error(t('marketplace.failedToAddToCart'));
                    }
                  }}
                  disabled={product.status === 'OUT_OF_STOCK'}
                  className='w-full bg-slate-700 hover:bg-slate-800 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-2.5 sm:py-3 text-sm sm:text-base min-h-[44px] transition-all rounded-lg shadow-md hover:shadow-lg'
                  aria-label={t('marketplace.addToCart')}
                >
                  <Plus className='w-4 h-4 sm:w-5 sm:h-5 mr-2' />
                  {!user
                    ? t('auth.loginRequired')
                    : product.status === 'OUT_OF_STOCK'
                      ? t('marketplace.outOfStock')
                      : t('marketplace.addToCart')}
                </Button>

                <Button
                  onClick={handleBuyNow}
                  disabled={product.status === 'OUT_OF_STOCK'}
                  className='w-full bg-indigo-700 hover:bg-indigo-800 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-2.5 sm:py-3 text-sm sm:text-base min-h-[44px] transition-all rounded-lg shadow-md hover:shadow-lg'
                  aria-label={t('marketplace.buyNow')}
                >
                  <ShoppingCart className='w-4 h-4 sm:w-5 sm:h-5 mr-2' />
                  {!user
                    ? t('auth.loginRequired')
                    : product.status === 'OUT_OF_STOCK'
                      ? t('marketplace.outOfStock')
                      : t('marketplace.buyNow')}
                </Button>
              </div>

              {/* Chat with Shop Button - Commented out for now */}
              {/* {product.shop && (
                <Button
                  variant='outline'
                  onClick={() => router.push(`/shops/${product.shop.id}/chat`)}
                  className='w-full'
                >
                  <MessageCircle className='w-4 h-4 mr-2' />
                  {t('marketplace.chatWithShop')}
                </Button>
              )} */}
            </div>

            {/* Features - Compact Cards */}
            <div className='grid grid-cols-2 gap-2 sm:gap-3 pt-4 sm:pt-5'>
              <div className='flex items-center gap-2.5 p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-900/30'>
                <Truck className='w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0' />
                <span className='text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300'>
                  {t('product.freeShipping')}
                </span>
              </div>
              <div className='flex items-center gap-2.5 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-900/30'>
                <Shield className='w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0' />
                <span className='text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300'>
                  {t('product.securePayment')}
                </span>
              </div>
              <div className='flex items-center gap-2.5 p-3 bg-purple-50 dark:bg-purple-950/20 rounded-lg border border-purple-200 dark:border-purple-900/30'>
                <RotateCcw className='w-4 h-4 text-purple-600 dark:text-purple-400 flex-shrink-0' />
                <span className='text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300'>
                  {t('product.easyReturns')}
                </span>
              </div>
              <div className='flex items-center gap-2.5 p-3 bg-orange-50 dark:bg-orange-950/20 rounded-lg border border-orange-200 dark:border-orange-900/30'>
                <Users className='w-4 h-4 text-orange-600 dark:text-orange-400 flex-shrink-0' />
                <span className='text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300'>
                  {product.playedCount} {t('product.played')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs - Modern Design */}
        <div className='mb-8 sm:mb-10 lg:mb-12'>
          <div className='bg-white dark:bg-gray-800 rounded-2xl p-1 mb-6 sm:mb-8 shadow-sm border border-gray-200 dark:border-gray-700'>
            <nav
              className='flex space-x-2 overflow-x-auto scrollbar-hide'
              aria-label='Tabs'
            >
              {[
                { id: 'description', name: t('product.description') },
                { id: 'specifications', name: t('product.specifications') },
                { id: 'reviews', name: t('product.reviews') },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`py-3 px-6 font-medium text-sm whitespace-nowrap flex items-center transition-all rounded-xl ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-md'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white'
                  }`}
                  aria-label={tab.name}
                >
                  {tab.name}
                  {tab.id === 'reviews' && (
                    <span
                      className={`ml-2 py-1 px-2 rounded-full text-xs font-semibold ${
                        activeTab === tab.id
                          ? 'bg-white/20 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {mockReviews.length}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content - Compact Card */}
          <div className='bg-white dark:bg-gray-800 rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 shadow-md border border-gray-200 dark:border-gray-700'>
            {activeTab === 'description' && (
              <div className='prose dark:prose-invert max-w-none'>
                <p
                  className='text-gray-700 dark:text-gray-300 leading-relaxed mb-6 truncate md:whitespace-normal md:overflow-visible'
                  title={product.description}
                >
                  {product.description}
                </p>
                {product.features && (
                  <div>
                    <h3 className='text-xl font-semibold text-gray-900 dark:text-white mb-4'>
                      {t('product.keyFeatures')}
                    </h3>
                    <ul className='space-y-2'>
                      {product.features.map((feature, index) => (
                        <li
                          key={index}
                          className='flex items-center gap-3 text-gray-700 dark:text-gray-300'
                        >
                          <CheckCircle className='w-5 h-5 text-green-500 flex-shrink-0' />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'specifications' && (
              <div>
                <h3 className='text-xl font-semibold text-gray-900 dark:text-white mb-6'>
                  {t('product.technicalSpecifications')}
                </h3>
                {product.specifications ? (
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                    {Object.entries(product.specifications).map(
                      ([key, value]) => (
                        <div
                          key={key}
                          className='flex justify-between items-center py-3 border-b border-gray-200 dark:border-gray-700 last:border-b-0'
                        >
                          <span className='font-medium text-gray-900 dark:text-white'>
                            {key}
                          </span>
                          <span className='text-gray-600 dark:text-gray-400'>
                            {value}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  <p className='text-gray-500 dark:text-gray-400'>
                    {t('product.noSpecificationsAvailable')}
                  </p>
                )}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div>
                <div className='flex items-center justify-between mb-8'>
                  <h3 className='text-xl font-semibold text-gray-900 dark:text-white'>
                    {t('product.customerReviews')}
                  </h3>
                  <Button variant='outline' size='sm'>
                    {t('product.writeReview')}
                  </Button>
                </div>

                {/* Reviews Summary */}
                <div className='bg-gray-50 dark:bg-gray-700/50 rounded-xl p-6 mb-8'>
                  <div className='flex items-center gap-4 mb-4'>
                    <div className='text-4xl font-bold text-gray-900 dark:text-white'>
                      {averageRating.toFixed(1)}
                    </div>
                    <div>
                      <div className='flex items-center mb-2'>
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-5 h-5 ${
                              i < Math.floor(averageRating)
                                ? 'text-amber-500 fill-current'
                                : 'text-gray-300 dark:text-gray-600'
                            }`}
                          />
                        ))}
                      </div>
                      <div className='text-sm text-gray-600 dark:text-gray-400'>
                        {mockReviews.length} {t('common.reviews')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Reviews List */}
                <div className='space-y-6'>
                  {mockReviews.map(review => (
                    <div
                      key={review.id}
                      className='border-b border-gray-200 dark:border-gray-700 pb-6 last:border-b-0'
                    >
                      <div className='flex items-start gap-4'>
                        <OptimizedImage
                          src={review.userAvatar}
                          alt={review.userName}
                          fill
                          className='rounded-full w-full h-full object-cover object-center'
                        />

                        <div className='flex-1'>
                          <div className='flex items-center gap-3 mb-2'>
                            <h4 className='font-semibold text-gray-900 dark:text-white'>
                              {review.userName}
                            </h4>
                            {review.isVerified && (
                              <span className='bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-400 text-xs px-2 py-1 rounded-full'>
                                {t('product.verifiedPurchase')}
                              </span>
                            )}
                            <div className='flex items-center'>
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-4 h-4 ${
                                    i < review.rating
                                      ? 'text-amber-500 fill-current'
                                      : 'text-gray-300 dark:text-gray-600'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>

                          <p className='text-gray-700 dark:text-gray-300 mb-3'>
                            {review.comment}
                          </p>

                          <div className='flex items-center justify-between'>
                            <div className='text-sm text-gray-500 dark:text-gray-400'>
                              {new Date(review.createdAt).toLocaleDateString()}
                            </div>
                            <div className='flex items-center gap-4'>
                              <button className='flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'>
                                <ThumbsUp className='w-4 h-4' />
                                {review.likes}
                              </button>
                              <button className='flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'>
                                <Flag className='w-4 h-4' />
                                {t('product.report')}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Products - Mobile Optimized with Horizontal Scroll */}
        {filteredRelatedProducts.length > 0 && (
          <div>
            <div className='flex items-center justify-between mb-4 sm:mb-6 lg:mb-8'>
              <h2 className='text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-white'>
                {t('product.relatedProducts')}
              </h2>
              <div className='md:hidden text-xs sm:text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1'>
                <span>{t('common.swipeToSeeMore')}</span>
                <ArrowRight className='w-3 h-3 sm:w-4 sm:h-4' />
              </div>
            </div>
            {/* Mobile: Horizontal Scroll (Progressive Enhancement), Desktop: Grid */}
            <div className='overflow-x-auto md:overflow-x-visible scrollbar-hide md:scrollbar-default'>
              <div className='flex gap-3 sm:gap-4 md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-4 lg:gap-6 pb-4 md:pb-0'>
                {filteredRelatedProducts.map(relatedProduct => (
                  <div
                    key={relatedProduct.id}
                    onClick={() => handleRelatedProductClick(relatedProduct)}
                    className='bg-white dark:bg-gray-800 rounded-lg p-3 sm:p-4 shadow-sm hover:shadow-lg flex-shrink-0 w-56 sm:w-64 md:w-auto md:h-full md:flex-shrink flex flex-col cursor-pointer transition-all duration-200 hover:scale-[1.02] group'
                    role='button'
                    tabIndex={0}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleRelatedProductClick(relatedProduct);
                      }
                    }}
                    aria-label={`View details for ${relatedProduct.name}`}
                  >
                    {/* Product Image */}
                    <div className='aspect-square bg-gray-200 dark:bg-gray-700 rounded-lg mb-4 overflow-hidden relative'>
                      {relatedProduct.images &&
                      relatedProduct.images.length > 0 ? (
                        <>
                          <OptimizedImage
                            src={relatedProduct.images[0]}
                            alt={relatedProduct.name}
                            fill
                            className='w-full h-full object-cover group-hover:scale-110 transition-transform duration-300'
                            sizes='(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw'
                          />
                          {/* View Details Overlay */}
                          <div className='absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-200 flex items-center justify-center'>
                            <span className='opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold shadow-lg'>
                              {t('common.view')}
                            </span>
                          </div>
                          {/* Out of Stock Badge */}
                          {relatedProduct.status === 'OUT_OF_STOCK' && (
                            <div className='absolute top-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-md shadow-md'>
                              {t('marketplace.outOfStock')}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className='w-full h-full flex items-center justify-center text-4xl text-gray-400'>
                          📦
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className='flex-1 flex flex-col'>
                      <h3 className='text-sm sm:text-base font-semibold text-gray-900 dark:text-white mb-1 sm:mb-2 line-clamp-2 leading-snug group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors'>
                        {relatedProduct.name}
                      </h3>

                      {/* Truncated Description */}
                      <p
                        className='text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-3 sm:mb-4 flex-1'
                        style={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          lineHeight: '1.4em',
                          maxHeight: '2.8em',
                        }}
                        title={relatedProduct.description}
                      >
                        {relatedProduct.description}
                      </p>

                      {/* Price */}
                      <div className='mb-3'>
                        <span className='text-base sm:text-lg font-bold text-orange-700'>
                          {formatCurrency(
                            relatedProduct.price,
                            relatedProduct.currency
                          )}
                        </span>
                      </div>

                      {/* Action Buttons */}
                      <div className='flex gap-2'>
                        <Button
                          size='sm'
                          variant='outline'
                          onClick={e => {
                            e.stopPropagation();
                            handleRelatedProductClick(relatedProduct);
                          }}
                          className='flex-1 relative z-10'
                          aria-label={t('common.view')}
                        >
                          <Eye className='w-3 h-3 sm:w-4 sm:h-4 mr-1' />
                          <span className='text-xs sm:text-sm'>
                            {t('common.view')}
                          </span>
                        </Button>
                        <Button
                          size='sm'
                          onClick={e =>
                            handleRelatedProductBuyNow(relatedProduct, e)
                          }
                          disabled={relatedProduct.status === 'OUT_OF_STOCK'}
                          className={`${
                            relatedProduct.status === 'OUT_OF_STOCK'
                              ? 'bg-gray-400 cursor-not-allowed'
                              : 'bg-orange-700 hover:bg-orange-800'
                          } text-white transition-colors text-xs sm:text-sm px-2 sm:px-3 relative z-10`}
                          aria-label={t('marketplace.buyNow')}
                        >
                          <ShoppingCart className='w-3 h-3 sm:w-4 sm:h-4' />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Vendor Banner - Simplified for Mobile */}
        <div className='mt-8 sm:mt-10'>
          <div className='bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-600 rounded-2xl sm:rounded-3xl p-6 sm:p-8 lg:p-12 text-white relative overflow-hidden shadow-2xl'>
            {/* Background Image */}
            <div className='absolute inset-0'>
              <OptimizedImage
                src={`/${locale}/images/bf.png`}
                alt='Vendor Banner Background'
                fill
                className='object-cover rounded-2xl sm:rounded-3xl'
                priority={false}
              />
              <div className='absolute inset-0 bg-gradient-to-br from-blue-900/85 via-purple-900/80 to-indigo-900/85 rounded-2xl sm:rounded-3xl'></div>
            </div>

            <div className='relative z-10'>
              {/* Mobile View: Simple Title + Button */}
              <div className='flex flex-col items-center text-center gap-6 lg:hidden'>
                <div className='bg-white/20 backdrop-blur-sm rounded-2xl p-4 inline-flex'>
                  <Store className='w-10 h-10 text-white' />
                </div>
                <h3 className='text-2xl sm:text-3xl font-bold max-w-md'>
                  {t('vendor.becomeAVendor')}
                </h3>
                <Button
                  onClick={() => router.push('/vendor-application')}
                  className='bg-white text-slate-700 hover:bg-slate-50 font-semibold px-8 py-4 rounded-xl text-base sm:text-lg shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 min-h-[48px]'
                >
                  {t('vendor.getStarted')}
                </Button>
              </div>

              {/* Desktop View: Full Content */}
              <div className='hidden lg:flex flex-col lg:flex-row items-center justify-between gap-8'>
                <div className='flex-1 text-center lg:text-left'>
                  <div className='flex items-center justify-center lg:justify-start gap-4 mb-6'>
                    <div className='bg-white/20 backdrop-blur-sm rounded-2xl p-4'>
                      <Store className='w-10 h-10 text-white' />
                    </div>
                    <div>
                      <h3 className='text-3xl xl:text-4xl font-bold mb-3'>
                        {t('vendor.becomeAVendor')}
                      </h3>
                      <p className='text-blue-100 text-lg xl:text-xl'>
                        {t('vendor.bannerDescription')}
                      </p>
                    </div>
                  </div>

                  <div className='grid grid-cols-3 gap-4 mb-6'>
                    <div className='bg-white/10 backdrop-blur-sm rounded-xl p-5 text-center hover:bg-white/20 transition-all duration-300 group'>
                      <div className='bg-white/20 rounded-full w-14 h-14 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform'>
                        <TrendingUp className='w-7 h-7 text-white' />
                      </div>
                      <h4 className='font-semibold mb-2 text-lg'>
                        {t('vendor.benefit1.title')}
                      </h4>
                      <p className='text-blue-100 text-sm'>
                        {t('vendor.benefit1.description')}
                      </p>
                    </div>

                    <div className='bg-white/10 backdrop-blur-sm rounded-xl p-5 text-center hover:bg-white/20 transition-all duration-300 group'>
                      <div className='bg-white/20 rounded-full w-14 h-14 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform'>
                        <Users className='w-7 h-7 text-white' />
                      </div>
                      <h4 className='font-semibold mb-2 text-lg'>
                        {t('vendor.benefit2.title')}
                      </h4>
                      <p className='text-blue-100 text-sm'>
                        {t('vendor.benefit2.description')}
                      </p>
                    </div>

                    <div className='bg-white/10 backdrop-blur-sm rounded-xl p-5 text-center hover:bg-white/20 transition-all duration-300 group'>
                      <div className='bg-white/20 rounded-full w-14 h-14 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform'>
                        <Zap className='w-7 h-7 text-white' />
                      </div>
                      <h4 className='font-semibold mb-2 text-lg'>
                        {t('vendor.benefit3.title')}
                      </h4>
                      <p className='text-blue-100 text-sm'>
                        {t('vendor.benefit3.description')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className='flex flex-col items-center gap-6'>
                  <div className='bg-white/20 backdrop-blur-sm rounded-2xl p-8 text-center hover:bg-white/30 transition-all duration-300'>
                    <div className='text-4xl xl:text-5xl font-bold mb-2'>
                      50,000+
                    </div>
                    <div className='text-blue-100 text-base'>
                      {t('vendor.activeUsers')}
                    </div>
                  </div>

                  <Button
                    onClick={() => router.push('/vendor-application')}
                    className='bg-white text-slate-700 hover:bg-slate-50 font-semibold px-10 py-5 rounded-xl text-xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105'
                  >
                    {t('vendor.getStarted')}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer isDark={theme === 'dark'} />

      {/* Payment Modal */}
      {(product || selectedRelatedProduct) && (
        <PaymentModal
          product={selectedRelatedProduct || product}
          isLotteryPlay={paymentType === 'lottery'}
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false);
            setSelectedRelatedProduct(null);
          }}
        />
      )}
    </div>
  );
}

export default ProductDetailsPage;
